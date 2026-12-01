import { readFile, stat } from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const NAME = /^[a-f0-9]{40}\.wav$/;
const DIR = path.join(process.cwd(), "storage", "audio");

export async function GET(req: Request, { params }: { params: Promise<{ name: string }> }) {
  const session = await auth();
  if (!session?.user?.id) return new NextResponse(null, { status: 401 });

  const { name } = await params;
  if (!NAME.test(name)) return new NextResponse(null, { status: 404 });

  const file = path.join(DIR, name);
  let etag: string;
  try {
    const info = await stat(file);
    etag = `"${info.size}-${Math.round(info.mtimeMs)}"`;
  } catch {
    return new NextResponse(null, { status: 404 });
  }

  const headers = {
    "Content-Type": "audio/wav",
    "Accept-Ranges": "bytes",
    "Cache-Control": "private, no-cache",
    ETag: etag,
  };
  if (req.headers.get("if-none-match") === etag) {
    return new NextResponse(null, { status: 304, headers });
  }

  let data: Buffer;
  try {
    data = await readFile(file);
  } catch {
    return new NextResponse(null, { status: 404 });
  }
  const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get("range") ?? "");
  if (range && (range[1] || range[2])) {
    const size = data.length;
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start >= size || start > end) {
      return new NextResponse(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    return new NextResponse(new Uint8Array(data.subarray(start, end + 1)), {
      status: 206,
      headers: {
        ...headers,
        "Content-Range": `bytes ${start}-${end}/${size}`,
        "Content-Length": String(end - start + 1),
      },
    });
  }

  return new NextResponse(new Uint8Array(data), {
    headers: { ...headers, "Content-Length": String(data.length) },
  });
}
