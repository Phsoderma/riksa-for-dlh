import { NextRequest, NextResponse } from "next/server";
import { GreaseTrapService } from "@/services/grease-trap.service";
import { getAuthUserContext } from "@/lib/auth-context";

// API-012: GET /api/v1/sppg/[sppg_id]/pasca-grease-trap/terbaru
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

    const latest = await GreaseTrapService.getLatestReading(user, sppgId);
    const history = await GreaseTrapService.getReadings(user, { sppgId, limit: 10 });

    return NextResponse.json({
      success: true,
      data: {
        latest,
        history,
      },
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_SCOPE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Anda tidak diizinkan mengakses data SPPG lain." },
        { status: 403 }
      );
    }
    console.error("API GET /api/v1/sppg/[sppg_id]/pasca-grease-trap/terbaru error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal mengambil data grease-trap." },
      { status: 500 }
    );
  }
}
