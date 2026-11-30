import { NextRequest, NextResponse } from "next/server";
import { GreaseTrapService } from "@/services/grease-trap.service";

// API-011: POST /api/v1/pasca-grease-trap/pembacaan
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();

    // Check if batch simulation trigger request (API-011 / AR-05)
    if (body.action === "BATCH_SIMULATE") {
      const count = body.count ? parseInt(body.count, 10) : 15;
      const targetSppgIds = Array.isArray(body.targetSppgIds)
        ? body.targetSppgIds.map((id: unknown) => Number(id)).filter((id: number) => !isNaN(id))
        : undefined;

      const simulatedBatch = await GreaseTrapService.generateBatchSimulation({
        count,
        targetSppgIds,
      });

      return NextResponse.json({
        success: true,
        data: simulatedBatch,
        total: simulatedBatch.length,
        message: `Simulasi batch pembacaan sensor berhasil dijalankan untuk ${simulatedBatch.length} SPPG.`,
      });
    }

    // Check if single simulation trigger request
    if (body.action === "SIMULATE") {
      const sppgId = parseInt(body.sppgId, 10);
      if (isNaN(sppgId)) {
        return NextResponse.json(
          { success: false, error: "INVALID_SPPG_ID", message: "ID SPPG tidak valid." },
          { status: 400 }
        );
      }

      const simulated = await GreaseTrapService.generateSimulatedReading(sppgId, body.scenario);
      return NextResponse.json({
        success: true,
        data: simulated,
        message: "Simulasi pembacaan sensor berhasil digenerate.",
      });
    }

    // Direct / External Sensor Contract (AR-05: sppgId, timestamp, oil_grease, ph, turbidity, availability)
    const result = await GreaseTrapService.recordReading({
      sppgId: body.sppgId,
      timestamp: body.timestamp || body.waktu_pembacaan,
      oil_grease: body.oil_grease,
      ph: body.ph,
      turbidity: body.turbidity,
      availability: body.availability || body.status_ketersediaan || "TERSEDIA",
      sumberData: body.sumber_data || "EKSTERNAL",
    });

    return NextResponse.json(
      {
        success: true,
        data: result,
        message: "Data pembacaan grease-trap berhasil diterima dan dievaluasi.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("API POST /api/v1/pasca-grease-trap/pembacaan error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal memproses data pembacaan sensor." },
      { status: 500 }
    );
  }
}
