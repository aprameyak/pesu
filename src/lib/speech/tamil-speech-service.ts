import { createHash } from "crypto";
import { mkdir, writeFile, access, rename, rm } from "fs/promises";
import path from "path";
import { prisma } from "@/lib/db";

export type TtsRequest = {
  text: string;
  voice?: string;
  model?: string;
  languageCode?: string;
  forceRegenerate?: boolean;
};

export type TtsResult = {
  audioAssetId: string;
  publicUrl: string;
  cached: boolean;
  status: "ready" | "failed" | "pending";
  errorMessage?: string;
};

export interface SpeechProvider {
  name: string;
  synthesize(params: {
    text: string;
    voice: string;
    model: string;
    languageCode: string;
  }): Promise<{ audioBuffer: Buffer; mimeType: string }>;
}

export class SarvamSpeechProvider implements SpeechProvider {
  name = "sarvam";

  async synthesize(params: {
    text: string;
    voice: string;
    model: string;
    languageCode: string;
  }): Promise<{ audioBuffer: Buffer; mimeType: string }> {
    const apiKey = process.env.SARVAM_API_KEY;
    if (!apiKey) {
      throw new Error("SARVAM_API_KEY is not configured");
    }

    const res = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        text: params.text,
        target_language_code: params.languageCode,
        model: params.model,
        speaker: params.voice,
        pace: 1.0,
        output_audio_codec: "wav",
      }),
    });

    if (!res.ok) {
      throw new Error(`Sarvam TTS failed (${res.status})`);
    }

    const data = (await res.json()) as { audios?: string[]; request_id?: string };
    const b64 = data.audios?.[0];
    if (!b64) throw new Error("Sarvam TTS returned no audio");

    return {
      audioBuffer: Buffer.from(b64, "base64"),
      mimeType: "audio/wav",
    };
  }
}

function cacheKey(text: string, model: string, voice: string, languageCode: string) {
  return createHash("sha256")
    .update([text, model, voice, languageCode].join("|"))
    .digest("hex")
    .slice(0, 40);
}

const FAILURE_COOLDOWN_MS = 5 * 60_000;

export function audioFileUrl(textHash: string) {
  return `/api/audio/file/${textHash}.wav`;
}

export class TamilSpeechService {
  private provider: SpeechProvider;
  private storageDir: string;
  private inflight = new Map<string, Promise<TtsResult>>();

  constructor(provider?: SpeechProvider) {
    this.provider = provider ?? new SarvamSpeechProvider();
    this.storageDir = path.join(process.cwd(), "storage", "audio");
  }

  private defaults() {
    return {
      model: process.env.SARVAM_TTS_MODEL || "bulbul:v3",
      voice: process.env.SARVAM_TTS_SPEAKER || "kavitha",
      languageCode: process.env.SARVAM_TTS_LANGUAGE || "ta-IN",
    };
  }

  private async onDisk(textHash: string) {
    try {
      await access(path.join(this.storageDir, `${textHash}.wav`));
      return true;
    } catch {
      return false;
    }
  }

  async getAudioForText(req: TtsRequest): Promise<TtsResult> {
    const { model, voice, languageCode } = {
      ...this.defaults(),
      ...(req.voice ? { voice: req.voice } : {}),
      ...(req.model ? { model: req.model } : {}),
      ...(req.languageCode ? { languageCode: req.languageCode } : {}),
    };

    const text = req.text.trim();
    if (!text) throw new Error("Empty TTS text");

    const textHash = cacheKey(text, model, voice, languageCode);
    const running = this.inflight.get(textHash);
    if (running) return running;

    const job = this.resolve({ text, textHash, model, voice, languageCode }, Boolean(req.forceRegenerate));
    this.inflight.set(textHash, job);
    try {
      return await job;
    } finally {
      this.inflight.delete(textHash);
    }
  }

  private async resolve(
    p: { text: string; textHash: string; model: string; voice: string; languageCode: string },
    forceRegenerate: boolean
  ): Promise<TtsResult> {
    const { text, textHash, model, voice, languageCode } = p;
    const base = { sourceText: text, provider: this.provider.name, model, voice, languageCode };
    const existing = await prisma.audioAsset.findUnique({ where: { textHash } });

    if (existing?.status === "ready" && !forceRegenerate && (await this.onDisk(textHash))) {
      return {
        audioAssetId: existing.id,
        publicUrl: audioFileUrl(textHash),
        cached: true,
        status: "ready",
      };
    }

    if (!process.env.SARVAM_API_KEY) {
      if (existing?.status === "ready" && (await this.onDisk(textHash))) {
        return {
          audioAssetId: existing.id,
          publicUrl: audioFileUrl(textHash),
          cached: true,
          status: "ready",
        };
      }
      const message = "SARVAM_API_KEY not set; generate when configured";
      const asset = await prisma.audioAsset.upsert({
        where: { textHash },
        create: { ...base, textHash, status: "pending", errorMessage: message },
        update: {},
      });
      return {
        audioAssetId: asset.id,
        publicUrl: "",
        cached: false,
        status: "pending",
        errorMessage: asset.errorMessage ?? undefined,
      };
    }

    if (
      existing?.status === "failed" &&
      !forceRegenerate &&
      Date.now() - existing.updatedAt.getTime() < FAILURE_COOLDOWN_MS
    ) {
      return {
        audioAssetId: existing.id,
        publicUrl: "",
        cached: false,
        status: "failed",
        errorMessage: existing.errorMessage ?? undefined,
      };
    }

    try {
      const { audioBuffer, mimeType } = await this.provider.synthesize({
        text,
        voice,
        model,
        languageCode,
      });

      await mkdir(this.storageDir, { recursive: true });
      const storagePath = path.join(this.storageDir, `${textHash}.wav`);
      const tempPath = `${storagePath}.${process.pid}.${Date.now()}.tmp`;
      try {
        await writeFile(tempPath, audioBuffer);
        await rename(tempPath, storagePath);
      } catch (writeError) {
        await rm(tempPath, { force: true });
        throw writeError;
      }

      const publicUrl = audioFileUrl(textHash);
      const ready = {
        status: "ready",
        filePath: storagePath,
        publicUrl,
        mimeType,
        errorMessage: null,
        generatedAt: new Date(),
      };
      const asset = await prisma.audioAsset.upsert({
        where: { textHash },
        create: { ...base, textHash, ...ready },
        update: { ...base, ...ready },
      });

      return { audioAssetId: asset.id, publicUrl, cached: false, status: "ready" };
    } catch (err) {
      const message = (err instanceof Error ? err.message : "TTS failed").slice(0, 300);
      if (existing?.status === "ready" && (await this.onDisk(textHash))) {
        return {
          audioAssetId: existing.id,
          publicUrl: audioFileUrl(textHash),
          cached: true,
          status: "ready",
          errorMessage: message,
        };
      }
      const asset = await prisma.audioAsset.upsert({
        where: { textHash },
        create: { ...base, textHash, status: "failed", errorMessage: message },
        update: { status: "failed", errorMessage: message },
      });

      return {
        audioAssetId: asset.id,
        publicUrl: "",
        cached: false,
        status: "failed",
        errorMessage: message,
      };
    }
  }

  async getAudio(audioAssetId: string, forceRegenerate = false): Promise<TtsResult | null> {
    const asset = await prisma.audioAsset.findUnique({ where: { id: audioAssetId } });
    if (!asset) return null;

    return this.getAudioForText({
      text: asset.sourceText,
      voice: asset.voice,
      model: asset.model,
      languageCode: asset.languageCode,
      forceRegenerate,
    });
  }
}

export const tamilSpeech = new TamilSpeechService();
