import { NextRequest, NextResponse } from "next/server";
import { UserAccountService } from "@/services/user-account.service";
import { getAuthUserContext } from "@/lib/auth-context";

// API-015: PATCH /api/v1/kelola-akun/sppg/[user_id]/status
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ user_id: string }> }
) {
  try {
    const user = await getAuthUserContext(req);
    const resolvedParams = await params;
    const userId = parseInt(resolvedParams.user_id, 10);

    if (isNaN(userId)) {
      return NextResponse.json(
        { success: false, error: "INVALID_ID", message: "ID akun tidak valid." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const isActive = body.isActive !== undefined ? body.isActive : 0;

    const updated = await UserAccountService.toggleStatus(user, userId, isActive);

    return NextResponse.json({
      success: true,
      data: updated,
      message: `Akun pengelola berhasil ${isActive === 1 ? "diaktifkan" : "dinonaktifkan"}.`,
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_ROLE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Hanya DLH yang dapat mengaktifkan/menonaktifkan akun pengelola." },
        { status: 403 }
      );
    }
    if (error.message === "NOT_FOUND") {
      return NextResponse.json(
        { success: false, error: "NOT_FOUND", message: "Akun pengelola tidak ditemukan." },
        { status: 404 }
      );
    }
    console.error("API PATCH /api/v1/kelola-akun/sppg/[user_id]/status error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal mengubah status akun." },
      { status: 500 }
    );
  }
}
