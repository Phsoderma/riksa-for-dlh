import { DashboardRepository, DashboardMetrics, SppgLatestSummary } from "@/repositories/dashboard.repository";

export class DashboardService {
  /**
   * Mengambil data agregasi summary metrics dan daftar ringkasan SPPG terbaru (API-007).
   * Hanya diperuntukkan bagi pengguna dengan otorisasi role 'DLH' (AR-04).
   */
  static async getDashboardData(
    userRole: string,
    search?: string,
    statusFilter?: string
  ): Promise<{
    metrics: DashboardMetrics;
    sppgList: SppgLatestSummary[];
    importantStatusNotice: string;
  }> {
    if (userRole !== "DLH") {
      throw new Error("FORBIDDEN_ROLE");
    }

    const [metrics, sppgList] = await Promise.all([
      DashboardRepository.getSummaryMetrics(),
      DashboardRepository.getLatestSppgList(search, statusFilter),
    ]);

    const importantStatusNotice =
      metrics.greaseTrapTerindikasi > 0
        ? `${metrics.greaseTrapTerindikasi} indikasi perlu ditinjau`
        : "Seluruh lokasi dalam kondisi aman";

    return {
      metrics,
      sppgList,
      importantStatusNotice,
    };
  }
}
