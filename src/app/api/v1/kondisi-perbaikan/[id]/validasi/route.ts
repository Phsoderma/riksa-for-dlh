import { NextRequest, NextResponse } from "next/server";
import { ConditionRepairService } from "@/services/condition-repair.service";
import { getAuthUserContext } from "@/lib/auth-context";

// API-010: PATCH /api/v1/kondisi-perbaikan/[id]/validasi
export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUserContext(req);
    const resolvedParams = await params;
    const id = parseInt(resolvedParams.id, 10);

    if (isNaN(id)) {
      return NextResponse.json(
        { success: false, error: "INVALID_ID", message: "ID catatan tidak valid." },
        { status: 400 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const validated = await ConditionRepairService.validateRecord(user, id, body?.catatanValidasi);

    return NextResponse.json({
      success: true,
      data: validated,
      message: "Catatan kondisi berhasil divalidasi.",
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_ROLE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Hanya DLH yang berwenang memvalidasi catatan kondisi." },
        { status: 403 }
      );
    }
    if (error.message === "NOT_FOUND") {
      return NextResponse.json(
        { success: false, error: "NOT_FOUND", message: "Catatan kondisi tidak ditemukan." },
        { status: 404 }
      );
    }
    console.error("API PATCH /api/v1/kondisi-perbaikan/[id]/validasi error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal memvalidasi catatan." },
      { status: 500 }
    );
  }
}
