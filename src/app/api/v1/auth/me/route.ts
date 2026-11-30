import { NextRequest, NextResponse } from "next/server";
import { getAuthUserContext } from "@/lib/auth-context";
import { UserRepository } from "@/repositories/user.repository";

export async function GET(req: NextRequest) {
  try {
    const userContext = await getAuthUserContext(req);

    const user = await UserRepository.findById(userContext.userId);

    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: "UNAUTHORIZED",
          message: "Sesi tidak valid atau telah berakhir.",
        },
        { status: 401 }
      );
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        sppgId: user.sppgId,
        firstName: user.firstName,
        lastName: user.lastName,
        isActive: user.isActive,
      },
    });
  } catch (error) {
    console.error("API GET /api/v1/auth/me error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "INTERNAL_ERROR",
        message: "Gagal memverifikasi sesi pengguna.",
      },
      { status: 500 }
    );
  }
}
