import { NextRequest, NextResponse } from "next/server";
import { UserAccountService } from "@/services/user-account.service";
import { getAuthUserContext } from "@/lib/auth-context";

// API-017: PATCH /api/v1/kelola-akun/sppg/[user_id]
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
    const updated = await UserAccountService.updatePengelola(user, userId, {
      firstName: body.firstName,
      lastName: body.lastName,
      sppgId: body.sppgId,
      password: body.password,
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Data akun pengelola berhasil diperbarui.",
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_ROLE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Hanya DLH yang dapat mengubah akun pengelola." },
        { status: 403 }
      );
    }
    if (error.message === "NOT_FOUND") {
      return NextResponse.json(
        { success: false, error: "NOT_FOUND", message: "Akun pengelola tidak ditemukan." },
        { status: 404 }
      );
    }
    if (error.message === "SPPG_ALREADY_HAS_PENGELOLA") {
      return NextResponse.json(
        { success: false, error: "CONFLICT", message: "SPPG ini sudah memiliki akun pengelola." },
        { status: 409 }
      );
    }
    console.error("API PATCH /api/v1/kelola-akun/sppg/[user_id] error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal memperbarui data akun." },
      { status: 500 }
    );
  }
}

// DELETE /api/v1/kelola-akun/sppg/[user_id]
export async function DELETE(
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

    await UserAccountService.deletePengelola(user, userId);

    return NextResponse.json({
      success: true,
      message: "Akun pengelola berhasil dihapus.",
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_ROLE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Hanya DLH yang dapat menghapus akun pengelola." },
        { status: 403 }
      );
    }
    if (error.message === "NOT_FOUND") {
      return NextResponse.json(
        { success: false, error: "NOT_FOUND", message: "Akun pengelola tidak ditemukan." },
        { status: 404 }
      );
    }
    console.error("API DELETE /api/v1/kelola-akun/sppg/[user_id] error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal menghapus akun pengelola." },
      { status: 500 }
    );
  }
}
