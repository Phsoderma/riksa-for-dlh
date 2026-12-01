import { NextRequest, NextResponse } from "next/server";
import { UserAccountService } from "@/services/user-account.service";
import { getAuthUserContext } from "@/lib/auth-context";

// API-014: GET /api/v1/kelola-akun/sppg
export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUserContext(req);
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const status = searchParams.get("status") || undefined;

    const list = await UserAccountService.getPengelolaList(user, search, status);

    return NextResponse.json({
      success: true,
      data: list,
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_ROLE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Hanya DLH yang memiliki akses manajemen akun pengelola." },
        { status: 403 }
      );
    }
    console.error("API GET /api/v1/kelola-akun/sppg error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal mengambil daftar akun pengelola." },
      { status: 500 }
    );
  }
}

// API-013: POST /api/v1/kelola-akun/sppg
export async function POST(req: NextRequest) {
  try {
    const user = await getAuthUserContext(req);
    const body = await req.json();

    const newAccount = await UserAccountService.createPengelola(user, {
      username: body.username,
      email: body.email,
      password: body.password,
      firstName: body.firstName,
      lastName: body.lastName,
      sppgId: body.sppgId,
    });

    return NextResponse.json(
      {
        success: true,
        data: newAccount,
        message: "Akun pengelola berhasil dibuat.",
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message === "FORBIDDEN_ROLE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Hanya DLH yang dapat membuat akun pengelola." },
        { status: 403 }
      );
    }
    if (error.message === "USERNAME_ALREADY_EXISTS" || error.message === "EMAIL_ALREADY_EXISTS") {
      return NextResponse.json(
        { success: false, error: "CONFLICT", message: "Username atau Email sudah terdaftar." },
        { status: 409 }
      );
    }
    if (error.message === "SPPG_ALREADY_HAS_PENGELOLA") {
      return NextResponse.json(
        { success: false, error: "CONFLICT", message: "SPPG ini sudah memiliki akun pengelola." },
        { status: 409 }
      );
    }
    if (error.message === "VALIDATION_ERROR") {
      return NextResponse.json(
        { success: false, error: "VALIDATION_ERROR", message: "Mohon lengkapi seluruh field akun dan lingkup SPPG." },
        { status: 400 }
      );
    }
    console.error("API POST /api/v1/kelola-akun/sppg error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal membuat akun pengelola." },
      { status: 500 }
    );
  }
}
