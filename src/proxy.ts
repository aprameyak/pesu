import { NextResponse, type NextRequest } from "next/server";
import { isSafeCallback } from "@/lib/callback-url";
import { SESSION_COOKIE } from "@/lib/session-cookie";

const CALLBACK_COOKIES = ["authjs.callback-url", "__Secure-authjs.callback-url"];

function validCallbackCookie(value: string, origin: string) {
  let decoded = value;
  try {
    decoded = decodeURIComponent(value);
  } catch {
    return false;
  }
  if (decoded.startsWith(`${origin}/`)) return isSafeCallback(decoded.slice(origin.length));
  return isSafeCallback(decoded);
}

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/auth")) {
    const callbacks = request.nextUrl.searchParams.getAll("callbackUrl");
    if (callbacks.some((value) => !isSafeCallback(value))) {
      const url = request.nextUrl.clone();
      url.searchParams.delete("callbackUrl");
      return NextResponse.redirect(url);
    }
    const bad = CALLBACK_COOKIES.filter((name) => {
      const cookie = request.cookies.get(name);
      return cookie !== undefined && !validCallbackCookie(cookie.value, request.nextUrl.origin);
    });
    if (bad.length > 0) {
      const headers = new Headers(request.headers);
      const kept = (request.headers.get("cookie") ?? "")
        .split(";")
        .map((part) => part.trim())
        .filter((part) => part && !bad.includes(part.split("=")[0]));
      if (kept.length > 0) headers.set("cookie", kept.join("; "));
      else headers.delete("cookie");
      const response = NextResponse.next({ request: { headers } });
      for (const name of bad) response.cookies.delete(name);
      return response;
    }
    return NextResponse.next();
  }

  const response = NextResponse.next();
  if (!request.cookies.get(SESSION_COOKIE)) {
    response.cookies.set(SESSION_COOKIE, crypto.randomUUID(), {
      httpOnly: true,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return response;
}

export const config = {
  matcher: ["/", "/login", "/signup", "/forgot-password", "/api/auth/:path*"],
};
