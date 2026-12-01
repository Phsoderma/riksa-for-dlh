import { NextRequest, NextResponse } from "next/server";
import { verifySessionToken, SESSION_COOKIE_NAME } from "@/lib/session";

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Handle root path "/"
  if (pathname === "/") {
    const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    if (token) {
      const session = await verifySessionToken(token);
      if (session) {
        if (session.role === "DLH") {
          return NextResponse.redirect(new URL("/admin/dashboard", req.url));
        }
        if (session.role === "PENGELOLA_SPPG") {
          return NextResponse.redirect(new URL("/sppg/profil", req.url));
        }
      }
    }
    return NextResponse.redirect(new URL("/login", req.url));
  }

  // Paths requiring role authentication
  const isAdminPath = pathname.startsWith("/admin");
  const isSppgPath = pathname.startsWith("/sppg");

  if (!isAdminPath && !isSppgPath) {
    return NextResponse.next();
  }

  // 1. Check JWT token in HTTP-only cookie
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (!token) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // 2. Verify and decode JWT token (using jose for Edge Runtime compatibility)
  const session = await verifySessionToken(token);

  if (!session) {
    // Invalid or expired token -> redirect to login and clear cookie
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("redirect", pathname);
    const res = NextResponse.redirect(loginUrl);
    res.cookies.delete(SESSION_COOKIE_NAME);
    res.cookies.delete("user_session");
    return res;
  }

  // 3. Enforce Role-Based Access Control (AR-04 & Matriks Hak Akses)
  // - /admin/* HANYA untuk role 'DLH'
  if (isAdminPath && session.role !== "DLH") {
    // If Pengelola tries to access admin area, redirect to their home or login
    return NextResponse.redirect(new URL("/sppg/profil", req.url));
  }

  // - /sppg/* HANYA untuk role 'PENGELOLA_SPPG'
  if (isSppgPath && session.role !== "PENGELOLA_SPPG") {
    // If DLH tries to access Pengelola portal, redirect to admin dashboard
    return NextResponse.redirect(new URL("/admin/dashboard", req.url));
  }

  // 4. Pass authenticated user information in request headers for API / Server Components
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-user-id", session.id.toString());
  requestHeaders.set("x-user-role", session.role);
  if (session.sppgId !== null && session.sppgId !== undefined) {
    requestHeaders.set("x-user-sppg-id", session.sppgId.toString());
  }

  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    "/",
    "/admin/:path*",
    "/sppg/:path*",
  ],
};
