import { NextRequest, NextResponse } from "next/server";
import { GreaseTrapService } from "@/services/grease-trap.service";
import { getAuthUserContext } from "@/lib/auth-context";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUserContext(req);
    const { searchParams } = new URL(req.url);

    const sppgId = searchParams.get("sppg_id") ? parseInt(searchParams.get("sppg_id")!, 10) : undefined;
    const status = searchParams.get("status") || undefined;

    const readings = await GreaseTrapService.getReadings(user, {
      sppgId,
      statusVerifikasi: status,
      limit: 50,
    });

    return NextResponse.json({
      success: true,
      data: readings,
    });
  } catch (error) {
    console.error("API GET /api/v1/pasca-grease-trap error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal mengambil data grease-trap." },
      { status: 500 }
    );
  }
}
