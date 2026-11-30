import { NextRequest, NextResponse } from "next/server";
import { ConditionRepairService } from "@/services/condition-repair.service";
import { getAuthUserContext } from "@/lib/auth-context";

// API-016: PATCH /api/v1/sppg/[sppg_id]/kondisi-perbaikan/[id]
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ sppg_id: string; id: string }> }
) {
  try {
    const user = await getAuthUserContext(req);
    const resolvedParams = await params;
    const sppgId = parseInt(resolvedParams.sppg_id, 10);
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(sppgId) || isNaN(id)) {
      return NextResponse.json(
        { success: false, error: "INVALID_ID", message: "ID SPPG atau ID catatan tidak valid." },
        { status: 400 }
      );
    }

    if (user.role === "PENGELOLA_SPPG" && user.sppgId !== sppgId) {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Anda tidak memiliki akses ke SPPG ini." },
        { status: 403 }
      );
    }

    const body = await req.json();
    const updated = await ConditionRepairService.updateWaitingRecord(user, id, {
      kondisiFasilitas: body.kondisiFasilitas,
      catatanPerbaikan: body.catatanPerbaikan,
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: "Catatan kondisi berhasil diperbarui.",
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_ROLE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Hanya Pengelola SPPG yang berwenang mengubah catatan kondisi." },
        { status: 403 }
      );
    }
    if (error.message === "FORBIDDEN_SCOPE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Anda hanya dapat mengubah catatan pada SPPG Anda sendiri." },
        { status: 403 }
      );
    }
    if (error.message === "RECORD_ALREADY_VALIDATED") {
      return NextResponse.json(
        { success: false, error: "BAD_REQUEST", message: "Catatan yang sudah divalidasi tidak dapat diubah." },
        { status: 400 }
      );
    }
    if (error.message === "NOT_FOUND") {
      return NextResponse.json(
        { success: false, error: "NOT_FOUND", message: "Catatan kondisi tidak ditemukan." },
        { status: 404 }
      );
    }
    console.error("API PATCH /api/v1/sppg/[sppg_id]/kondisi-perbaikan/[id] error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal memperbarui catatan kondisi." },
      { status: 500 }
    );
  }
}
