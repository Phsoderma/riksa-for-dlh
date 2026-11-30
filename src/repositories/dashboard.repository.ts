import { prisma } from "@/lib/prisma";

export interface DashboardMetrics {
  totalSppg: number;
  laporanHariIni: number;
  menungguValidasi: number;
  greaseTrapTerindikasi: number;
}

export interface SppgLatestSummary {
  id: number;
  namaSppg: string;
  alamat: string;
  latestLaporanDate: Date | null;
  latestKondisiStatus: string | null; // 'MENUNGGU' | 'TERVALIDASI' | null
  latestGreaseTrapStatus: string | null; // 'NORMAL' | 'TERINDIKASI' | null
  latestGreaseTrapAvailability: string | null; // 'TERSEDIA' | 'TIDAK_TERSEDIA' | null
}

export class DashboardRepository {
  static async getSummaryMetrics(): Promise<DashboardMetrics> {
    const totalSppg = await prisma.sppg.count();

    // Start of today (00:00:00 UTC/Local)
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const laporanHariIni = await prisma.laporanSampah.count({
      where: {
        tanggalLaporan: {
          gte: today,
        },
      },
    });

    const menungguValidasi = await prisma.kondisiPerbaikan.count({
      where: {
        statusValidasi: "MENUNGGU",
      },
    });

    // Count of latest readings that are TERINDIKASI
    const terindikasiCount = await prisma.verifikasiGreaseTrap.count({
      where: {
        statusVerifikasi: "TERINDIKASI",
      },
    });

    return {
      totalSppg,
      laporanHariIni,
      menungguValidasi,
      greaseTrapTerindikasi: terindikasiCount,
    };
  }

  static async getLatestSppgList(search?: string, statusFilter?: string): Promise<SppgLatestSummary[]> {
    const sppgs = await prisma.sppg.findMany({
      where: search
        ? {
            OR: [
              { namaSppg: { contains: search } },
              { alamat: { contains: search } },
              ...(isNaN(Number(search)) ? [] : [{ id: Number(search) }]),
            ],
          }
        : undefined,
      include: {
        laporanSampah: {
          orderBy: { tanggalLaporan: "desc" },
          take: 1,
        },
        kondisiPerbaikan: {
          orderBy: { tanggalCatatan: "desc" },
          take: 1,
        },
        verifikasiGreaseTrap: {
          orderBy: { waktuPembacaan: "desc" },
          take: 1,
        },
      },
      orderBy: { id: "asc" },
      take: 20, // Limit initial display for responsive dashboard
    });

    const results: SppgLatestSummary[] = sppgs.map((s) => ({
      id: s.id,
      namaSppg: s.namaSppg,
      alamat: s.alamat,
      latestLaporanDate: s.laporanSampah[0]?.tanggalLaporan ?? null,
      latestKondisiStatus: s.kondisiPerbaikan[0]?.statusValidasi ?? null,
      latestGreaseTrapStatus: s.verifikasiGreaseTrap[0]?.statusVerifikasi ?? null,
      latestGreaseTrapAvailability: s.verifikasiGreaseTrap[0]?.statusKetersediaan ?? null,
    }));

    if (statusFilter && statusFilter !== "ALL") {
      return results.filter((item) => {
        if (statusFilter === "TERINDIKASI") return item.latestGreaseTrapStatus === "TERINDIKASI";
        if (statusFilter === "MENUNGGU") return item.latestKondisiStatus === "MENUNGGU";
        if (statusFilter === "NORMAL") return item.latestGreaseTrapStatus === "NORMAL";
        return true;
      });
    }

    return results;
  }
}
