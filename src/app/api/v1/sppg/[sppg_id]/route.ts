import { NextRequest, NextResponse } from "next/server";
import { SppgService } from "@/services/sppg.service";
import { getAuthUserContext } from "@/lib/auth-context";

// API-003: GET /api/v1/sppg/[sppg_id]
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ sppg_id: string }> }
) {
  try {
    const user = await getAuthUserContext(req);
    const resolvedParams = await params;
    const sppgId = parseInt(resolvedParams.sppg_id, 10);

    if (isNaN(sppgId)) {
      return NextResponse.json(
        { success: false, error: "INVALID_ID", message: "ID SPPG tidak valid." },
        { status: 400 }
      );
    }

    const sppg = await SppgService.getSppgDetail(user, sppgId);

    return NextResponse.json({
      success: true,
      data: sppg,
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_SCOPE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Anda tidak memiliki akses ke SPPG ini." },
        { status: 403 }
      );
    }
    if (error.message === "NOT_FOUND") {
      return NextResponse.json(
        { success: false, error: "NOT_FOUND", message: "SPPG tidak ditemukan." },
        { status: 404 }
      );
    }
    console.error("API GET /api/v1/sppg/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal mengambil detail SPPG." },
      { status: 500 }
    );
  }
}

// API-004: PUT /api/v1/sppg/[sppg_id]
export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ sppg_id: string }> }
) {
  try {
    const user = await getAuthUserContext(req);
    const resolvedParams = await params;
    const sppgId = parseInt(resolvedParams.sppg_id, 10);

    if (isNaN(sppgId)) {
      return NextResponse.json(
        { success: false, error: "INVALID_ID", message: "ID SPPG tidak valid." },
        { status: 400 }
      );
    }

    const body = await req.json();
    const updated = await SppgService.updateSppgProfile(user, sppgId, {
      namaSppg: body.namaSppg,
      alamat: body.alamat,
      luasArea: body.luasArea,
      jumlahPenerimaManfaat: body.jumlahPenerimaManfaat,
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Profil SPPG berhasil diperbarui.",
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_SCOPE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Anda tidak memiliki akses untuk mengubah SPPG ini." },
        { status: 403 }
      );
    }
    if (error.message === "INVALID_LUAS_AREA" || error.message === "INVALID_PENERIMA_MANFAAT") {
      return NextResponse.json(
        { success: false, error: "VALIDATION_ERROR", message: "Nilai luas area dan penerima manfaat tidak boleh negatif." },
        { status: 400 }
      );
    }
    console.error("API PUT /api/v1/sppg/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal memperbarui profil SPPG." },
      { status: 500 }
    );
  }
}
