import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/services/auth.service";
import { SESSION_COOKIE_NAME } from "@/lib/session";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { identifier, password } = body;

    const result = await AuthService.login(identifier, password);

    if (!result.success || !result.token) {
      const statusCode = result.error === "ACCOUNT_INACTIVE" ? 403 : 401;
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          message: result.message,
        },
        { status: statusCode }
      );
    }

    const response = NextResponse.json(
      {
        success: true,
        user: result.user,
        message: "Login berhasil.",
      },
      { status: 200 }
    );

    // Set secure HTTP-only JWT session cookie
    response.cookies.set(SESSION_COOKIE_NAME, result.token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24, // 24 jam
      sameSite: "lax",
    });

    // Also set client readable session data for UI helper
    response.cookies.set("user_session", JSON.stringify(result.user), {
      httpOnly: false,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24,
      sameSite: "lax",
    });

    return response;
  } catch (error) {
    console.error("API /api/v1/auth/login error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "INTERNAL_ERROR",
        message: "Terjadi kesalahan server.",
      },
      { status: 500 }
    );
  }
}
