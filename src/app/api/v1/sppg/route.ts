import { NextRequest, NextResponse } from "next/server";
import { SppgService } from "@/services/sppg.service";
import { getAuthUserContext } from "@/lib/auth-context";

export async function GET(req: NextRequest) {
  try {
    const user = await getAuthUserContext(req);
    const { searchParams } = new URL(req.url);

    const search = searchParams.get("search") || undefined;
    const page = searchParams.get("page") ? parseInt(searchParams.get("page")!, 10) : 1;
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : 15;

    const result = await SppgService.getSppgList(user, { search, page, limit });

    return NextResponse.json({
      success: true,
      data: result.data,
      pagination: {
        page: result.page,
        total: result.total,
        totalPages: result.totalPages,
        limit: result.limit,
      },
    });
  } catch (error: any) {
    if (error.message === "FORBIDDEN_ROLE") {
      return NextResponse.json(
        { success: false, error: "FORBIDDEN", message: "Hanya DLH yang dapat melihat seluruh daftar SPPG." },
        { status: 403 }
      );
    }
    console.error("API GET /api/v1/sppg error:", error);
    return NextResponse.json(
      { success: false, error: "INTERNAL_ERROR", message: "Gagal mengambil daftar SPPG." },
      { status: 500 }
    );
  }
}
