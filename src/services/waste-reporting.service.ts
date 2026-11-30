import { LaporanSampahRepository } from "@/repositories/laporan-sampah.repository";
import { UserContext } from "@/services/sppg.service";

export class WasteReportingService {
  /**
   * Mengambil riwayat laporan sampah harian (API-006).
   * Otorisasi: DLH dapat melihat seluruh SPPG / filter SPPG mana saja;
   * PENGELOLA_SPPG HANYA dapat melihat SPPG miliknya sendiri (AR-04).
   */
  static async getReports(
    user: UserContext,
    options: {
      sppgId?: number;
      jenisSampah?: string;
      startDate?: Date;
      endDate?: Date;
    }
  ) {
    if (user.role === "PENGELOLA_SPPG") {
      if (options.sppgId && options.sppgId !== user.sppgId) {
        throw new Error("FORBIDDEN_SCOPE");
      }
      return LaporanSampahRepository.findMany({
        ...options,
        sppgId: user.sppgId!,
      });
    }

    return LaporanSampahRepository.findMany(options);
  }

  /**
   * Mencatat laporan sampah harian baru (API-005).
   * Hak akses: HANYA PENGELOLA_SPPG untuk SPPG miliknya sendiri (AR-04, FR-002).
   */
  static async createReport(
    user: UserContext,
    targetSppgId: number,
    payload: {
      tanggalLaporan: string | Date;
      jenisSampah: string;
      berat: number | string;
    }
  ) {
    if (user.role !== "PENGELOLA_SPPG") {
      throw new Error("FORBIDDEN_ROLE"); // DLH dilarang input sampah harian
    }

    if (user.sppgId !== targetSppgId) {
      throw new Error("FORBIDDEN_SCOPE");
    }

    if (!payload.tanggalLaporan || !payload.jenisSampah || payload.berat === undefined) {
      throw new Error("VALIDATION_ERROR");
    }

    if (Number(payload.berat) < 0) {
      throw new Error("INVALID_WEIGHT");
    }

    return LaporanSampahRepository.create({
      sppgId: targetSppgId,
      tanggalLaporan: new Date(payload.tanggalLaporan),
      jenisSampah: payload.jenisSampah.trim(),
      berat: payload.berat,
    });
  }
}
