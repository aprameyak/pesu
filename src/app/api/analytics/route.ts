import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { isClientAnalyticsEvent, trackEvent } from "@/lib/analytics";
import { allow } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) return NextResponse.json({ ok: false }, { status: 401 });
  if (!allow(`analytics:${session.user.id}`, 120, 60_000)) {
    return NextResponse.json({ ok: false }, { status: 429 });
  }

  let body: { event?: unknown; payload?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  const event = typeof body.event === "string" ? body.event : "";
  if (!isClientAnalyticsEvent(event)) return NextResponse.json({ ok: false }, { status: 400 });

  const payload =
    body.payload && typeof body.payload === "object" && !Array.isArray(body.payload)
      ? (body.payload as Record<string, unknown>)
      : undefined;
  if (payload && JSON.stringify(payload).length > 1000) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  await trackEvent(event, session.user.id, payload);
  return NextResponse.json({ ok: true });
}
