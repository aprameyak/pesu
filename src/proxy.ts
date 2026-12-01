import { NextResponse, type NextRequest } from "next/server";
import { isSafeCallback } from "@/lib/callback-url";
import { SESSION_COOKIE } from "@/lib/session-cookie";

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname.startsWith("/api/auth")) {
    const callbacks = request.nextUrl.searchParams.getAll("callbackUrl");
    if (callbacks.some((value) => !isSafeCallback(value))) {
      const url = request.nextUrl.clone();
      url.searchParams.delete("callbackUrl");
      return NextResponse.redirect(url);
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
