import { NextRequest, NextResponse } from "next/server";
import { ConditionRepairService } from "@/services/condition-repair.service";
import { getAuthUserContext } from "@/lib/auth-context";

// API-009: GET /api/v1/sppg/[sppg_id]/kondisi-perbaikan or GET /api/v1/kondisi-perbaikan
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ sppg_id?: string }> }
) {
  try {
    const user = await getAuthUserContext(req);
    const resolvedParams = await params;
    const { searchParams } = new URL(req.url);

    const paramSppgId = resolvedParams?.sppg_id ? parseInt(resolvedParams.sppg_id, 10) : undefined;
    const querySppgId = searchParams.get("sppg_id") ? parseInt(searchParams.get("sppg_id")!, 10) : undefined;
    const targetSppgId = paramSppgId || querySppgId;

    const statusValidasi = searchParams.get("status") || undefined;

    const records = await ConditionRepairService.getRecords(user, {
      sppgId: targetSppgId,
      statusValidasi,
    });

    return NextResponse.json({
      success: true,
      data: records,
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_SCOPE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Anda tidak diizinkan mengakses data SPPG lain." },
        { status: 403 }
      );
    }
    console.error("API GET /api/v1/kondisi-perbaikan error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal mengambil data kondisi perbaikan." },
      { status: 500 }
    );
  }
}

// API-008: POST /api/v1/sppg/[sppg_id]/kondisi-perbaikan
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sppg_id: string }> }
) {
  try {
    const user = await getAuthUserContext(req);
    const resolvedParams = await params;
    const sppgId = parseInt(resolvedParams.sppg_id, 10);

    const body = await req.json();
    const created = await ConditionRepairService.createRecord(user, sppgId, {
      tanggalCatatan: body.tanggalCatatan,
      kondisiFasilitas: body.kondisiFasilitas,
      catatanPerbaikan: body.catatanPerbaikan,
    });

    return NextResponse.json(
      {
        success: true,
        data: created,
        message: "Catatan kondisi berhasil dibuat.",
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message === "FORBIDDEN_ROLE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Hanya Pengelola SPPG yang berwenang mencatat kondisi fasilitas." },
        { status: 403 }
      );
    }
    if (error.message === "FORBIDDEN_SCOPE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Anda hanya dapat mencatat pada SPPG Anda sendiri." },
        { status: 403 }
      );
    }
    console.error("API POST /api/v1/sppg/[sppg_id]/kondisi-perbaikan error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal membuat catatan kondisi." },
      { status: 500 }
    );
  }
}
