import { NextRequest, NextResponse } from "next/server";
import { DashboardService } from "@/services/dashboard.service";
import { getAuthUserContext } from "@/lib/auth-context";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || undefined;
    const filter = searchParams.get("filter") || undefined;

    // Standard UserContext resolution (AR-04)
    const user = await getAuthUserContext(req);

    if (user.role !== "DLH") {
      return NextResponse.json(
        {
          success: false,
          error: "FORBIDDEN",
          message: "Akses dashboard monitoring hanya diperuntukkan bagi DLH.",
        },
        { status: 403 }
      );
    }

    const data = await DashboardService.getDashboardData(user.role, search, filter);

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("API /api/v1/dashboard/terbaru error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "INTERNAL_ERROR",
        message: "Gagal mengambil data dashboard.",
      },
      { status: 500 }
    );
  }
}
