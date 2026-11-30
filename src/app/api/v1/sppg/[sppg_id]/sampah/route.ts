import { NextRequest, NextResponse } from "next/server";
import { WasteReportingService } from "@/services/waste-reporting.service";
import { getAuthUserContext } from "@/lib/auth-context";

// API-006 (Global/Parametric): GET /api/v1/sppg/[sppg_id]/sampah or GET /api/v1/sampah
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

    const jenisSampah = searchParams.get("jenis") || undefined;
    const dateStr = searchParams.get("date") || undefined;

    let startDate: Date | undefined;
    let endDate: Date | undefined;
    if (dateStr) {
      startDate = new Date(dateStr);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(dateStr);
      endDate.setHours(23, 59, 59, 999);
    }

    const reports = await WasteReportingService.getReports(user, {
      sppgId: targetSppgId,
      jenisSampah,
      startDate,
      endDate,
    });

    return NextResponse.json({
      success: true,
      data: reports,
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_SCOPE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Anda tidak diizinkan mengakses laporan sampah SPPG lain." },
        { status: 403 }
      );
    }
    console.error("API GET /api/v1/sampah error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal mengambil data laporan sampah." },
      { status: 500 }
    );
  }
}

// API-005: POST /api/v1/sppg/[sppg_id]/sampah
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ sppg_id: string }> }
) {
  try {
    const user = await getAuthUserContext(req);
    const resolvedParams = await params;
    const sppgId = parseInt(resolvedParams.sppg_id, 10);

    const body = await req.json();
    const created = await WasteReportingService.createReport(user, sppgId, {
      tanggalLaporan: body.tanggalLaporan,
      jenisSampah: body.jenisSampah,
      berat: body.berat,
    });

    return NextResponse.json(
      {
        success: true,
        data: created,
        message: "Laporan sampah harian berhasil dicatat.",
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error.message === "FORBIDDEN_ROLE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Hanya Pengelola SPPG yang berwenang mencatat laporan sampah." },
        { status: 403 }
      );
    }
    if (error.message === "FORBIDDEN_SCOPE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Anda hanya dapat mencatat laporan pada SPPG Anda sendiri." },
        { status: 403 }
      );
    }
    if (error.message === "INVALID_WEIGHT") {
      return NextResponse.json(
        { success: false, error: "VALIDATION_ERROR", message: "Berat sampah tidak boleh bernilai negatif." },
        { status: 400 }
      );
    }
    console.error("API POST /api/v1/sppg/[sppg_id]/sampah error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal mencatat laporan sampah." },
      { status: 500 }
    );
  }
}
