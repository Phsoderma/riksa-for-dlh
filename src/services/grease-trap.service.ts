import { VerifikasiGreaseTrapRepository } from "@/repositories/verifikasi-grease-trap.repository";
import { SppgRepository } from "@/repositories/sppg.repository";
import { UserContext } from "@/services/sppg.service";

export interface SensorReadingInput {
  sppgId: number;
  timestamp?: string | Date;
  oil_grease?: number | string | null;
  ph?: number | string | null;
  turbidity?: number | string | null;
  availability: "TERSEDIA" | "TIDAK_TERSEDIA";
  sumberData?: "SIMULASI" | "EKSTERNAL";
}

export class GreaseTrapService {
  /**
   * Evaluator status verifikasi berdasarkan Architecture Rules (AR-06 & AR-07).
   * - AR-07: Jika availability === 'TIDAK_TERSEDIA', statusVerifikasi = null ("Data tidak tersedia").
   * - AR-06: Status verifikasi HANYA dihitung dari nilai oil_grease:
   *     <= 5.0 mg/L -> 'NORMAL'
   *     > 5.0 mg/L  -> 'TERINDIKASI'
   * - Nilai pH dan turbidity HANYA pendukung, TIDAK memengaruhi status.
   */
  static evaluateStatus(
    availability: "TERSEDIA" | "TIDAK_TERSEDIA",
    oilGrease?: number | string | null
  ): "NORMAL" | "TERINDIKASI" | null {
    if (availability === "TIDAK_TERSEDIA" || oilGrease === null || oilGrease === undefined) {
      return null;
    }

    const value = typeof oilGrease === "string" ? parseFloat(oilGrease) : Number(oilGrease);
    if (isNaN(value)) {
      return null;
    }

    return value <= 5.0 ? "NORMAL" : "TERINDIKASI";
  }

  /**
   * Menerima pembacaan eksternal atau menjalankan simulasi generator internal (API-011, AR-05).
   */
  static async recordReading(input: SensorReadingInput) {
    const waktuPembacaan = input.timestamp ? new Date(input.timestamp) : new Date();
    const statusVerifikasi = this.evaluateStatus(input.availability, input.oil_grease);

    return VerifikasiGreaseTrapRepository.create({
      sppgId: Number(input.sppgId),
      waktuPembacaan,
      oilGrease: input.availability === "TERSEDIA" && input.oil_grease !== undefined ? input.oil_grease : null,
      ph: input.availability === "TERSEDIA" && input.ph !== undefined ? input.ph : null,
      turbidity: input.availability === "TERSEDIA" && input.turbidity !== undefined ? input.turbidity : null,
      statusKetersediaan: input.availability,
      statusVerifikasi,
      sumberData: input.sumberData || "SIMULASI",
    });
  }

  /**
   * Generator simulasi pembacaan acak realistis untuk SPPG tertentu (AR-05).
   */
  static async generateSimulatedReading(sppgId: number, scenario?: "NORMAL" | "TERINDIKASI" | "TIDAK_TERSEDIA") {
    let availability: "TERSEDIA" | "TIDAK_TERSEDIA" = "TERSEDIA";
    let oil_grease: number | null = null;
    let ph: number | null = null;
    let turbidity: number | null = null;

    if (scenario === "TIDAK_TERSEDIA") {
      availability = "TIDAK_TERSEDIA";
    } else if (scenario === "TERINDIKASI") {
      availability = "TERSEDIA";
      oil_grease = parseFloat((5.1 + Math.random() * 12).toFixed(2)); // > 5.0 mg/L
      ph = parseFloat((5.5 + Math.random() * 1.5).toFixed(2));
      turbidity = parseFloat((25 + Math.random() * 80).toFixed(2));
    } else {
      // Default / Normal
      availability = "TERSEDIA";
      oil_grease = parseFloat((1.2 + Math.random() * 3.8).toFixed(2)); // <= 5.0 mg/L
      ph = parseFloat((6.5 + Math.random() * 1.2).toFixed(2));
      turbidity = parseFloat((5 + Math.random() * 20).toFixed(2));
    }

    return this.recordReading({
      sppgId,
      timestamp: new Date(),
      oil_grease,
      ph,
      turbidity,
      availability,
      sumberData: "SIMULASI",
    });
  }

  /**
   * Generator simulasi batch untuk beberapa atau seluruh SPPG (AR-05).
   */
  static async generateBatchSimulation(options?: {
    count?: number;
    targetSppgIds?: number[];
  }) {
    let sppgIdsToSimulate: number[] = [];

    if (options?.targetSppgIds && options.targetSppgIds.length > 0) {
      sppgIdsToSimulate = options.targetSppgIds;
    } else {
      // Ambil daftar SPPG dari repository
      const limit = options?.count && options.count > 0 ? options.count : 15;
      const result = await SppgRepository.findManyPaginated({ page: 1, limit });
      sppgIdsToSimulate = result.data.map((s) => s.id);
    }

    const results = [];
    for (const sppgId of sppgIdsToSimulate) {
      // Distribusi skenario realistis: 70% Normal, 20% Terindikasi, 10% Tidak Tersedia
      const rand = Math.random();
      let scenario: "NORMAL" | "TERINDIKASI" | "TIDAK_TERSEDIA" = "NORMAL";
      if (rand > 0.9) {
        scenario = "TIDAK_TERSEDIA";
      } else if (rand > 0.7) {
        scenario = "TERINDIKASI";
      }

      const reading = await this.generateSimulatedReading(sppgId, scenario);
      results.push(reading);
    }

    return results;
  }

  /**
   * Mengambil riwayat pembacaan sensor (API-012).
   * Otorisasi: DLH melihat seluruh SPPG; PENGELOLA_SPPG HANYA melihat SPPG sendiri (AR-04).
   */
  static async getReadings(
    user: UserContext,
    options: {
      sppgId?: number;
      statusVerifikasi?: string;
      limit?: number;
    }
  ) {
    if (user.role === "PENGELOLA_SPPG") {
      if (options.sppgId && options.sppgId !== user.sppgId) {
        throw new Error("FORBIDDEN_SCOPE");
      }
      return VerifikasiGreaseTrapRepository.findMany({
        ...options,
        sppgId: user.sppgId!,
      });
    }

    return VerifikasiGreaseTrapRepository.findMany(options);
  }

  /**
   * Mengambil pembacaan sensor terbaru untuk suatu SPPG.
   */
  static async getLatestReading(user: UserContext, targetSppgId: number) {
    if (user.role === "PENGELOLA_SPPG" && user.sppgId !== targetSppgId) {
      throw new Error("FORBIDDEN_SCOPE");
    }
    return VerifikasiGreaseTrapRepository.findLatestBySppg(targetSppgId);
  }
}
