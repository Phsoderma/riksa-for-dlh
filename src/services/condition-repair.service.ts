import { KondisiPerbaikanRepository } from "@/repositories/kondisi-perbaikan.repository";
import { UserContext } from "@/services/sppg.service";

export class ConditionRepairService {
  /**
   * Mengambil riwayat kondisi & perbaikan (API-009).
   * Otorisasi: DLH melihat seluruh SPPG / filter tertentu;
   * PENGELOLA_SPPG hanya melihat SPPG miliknya (AR-04).
   */
  static async getRecords(
    user: UserContext,
    options: {
      sppgId?: number;
      statusValidasi?: string;
    }
  ) {
    if (user.role === "PENGELOLA_SPPG") {
      if (options.sppgId && options.sppgId !== user.sppgId) {
        throw new Error("FORBIDDEN_SCOPE");
      }
      return KondisiPerbaikanRepository.findMany({
        ...options,
        sppgId: user.sppgId!,
      });
    }

    return KondisiPerbaikanRepository.findMany(options);
  }

  /**
   * Menambahkan catatan kondisi & perbaikan baru (API-008).
   * Hak akses: HANYA PENGELOLA_SPPG untuk SPPG miliknya sendiri (status awal 'MENUNGGU').
   */
  static async createRecord(
    user: UserContext,
    targetSppgId: number,
    payload: {
      tanggalCatatan: string | Date;
      kondisiFasilitas: string;
      catatanPerbaikan?: string;
    }
  ) {
    if (user.role !== "PENGELOLA_SPPG") {
      throw new Error("FORBIDDEN_ROLE");
    }

    if (user.sppgId !== targetSppgId) {
      throw new Error("FORBIDDEN_SCOPE");
    }

    if (!payload.tanggalCatatan || !payload.kondisiFasilitas) {
      throw new Error("VALIDATION_ERROR");
    }

    return KondisiPerbaikanRepository.create({
      sppgId: targetSppgId,
      tanggalCatatan: new Date(payload.tanggalCatatan),
      kondisiFasilitas: payload.kondisiFasilitas.trim(),
      catatanPerbaikan: payload.catatanPerbaikan?.trim(),
      createdBy: user.userId,
    });
  }

  /**
   * Mengubah catatan kondisi & perbaikan yang masih berstatus 'MENUNGGU' (API-016).
   * Hak akses: HANYA PENGELOLA_SPPG untuk SPPG miliknya sendiri (AR-04).
   * Jika status sudah TERVALIDASI, catatan tidak boleh diubah lagi.
   */
  static async updateWaitingRecord(
    user: UserContext,
    recordId: number,
    payload: {
      kondisiFasilitas?: string;
      catatanPerbaikan?: string;
    }
  ) {
    if (user.role !== "PENGELOLA_SPPG") {
      throw new Error("FORBIDDEN_ROLE");
    }

    const record = await KondisiPerbaikanRepository.findById(recordId);
    if (!record) {
      throw new Error("NOT_FOUND");
    }

    if (record.sppgId !== user.sppgId) {
      throw new Error("FORBIDDEN_SCOPE");
    }

    if (record.statusValidasi !== "MENUNGGU") {
      throw new Error("RECORD_ALREADY_VALIDATED");
    }

    return KondisiPerbaikanRepository.updateCatatan(recordId, {
      kondisiFasilitas: payload.kondisiFasilitas?.trim(),
      catatanPerbaikan: payload.catatanPerbaikan?.trim(),
    });
  }

  /**
   * Validasi catatan kondisi & perbaikan menjadi TERVALIDASI (API-010).
   * Hak akses: HANYA role DLH (AR-04, FR-004).
   */
  static async validateRecord(
    user: UserContext,
    recordId: number,
    catatanValidasi?: string
  ) {
    if (user.role !== "DLH") {
      throw new Error("FORBIDDEN_ROLE");
    }

    const record = await KondisiPerbaikanRepository.findById(recordId);
    if (!record) {
      throw new Error("NOT_FOUND");
    }

    return KondisiPerbaikanRepository.validate(recordId, user.userId, catatanValidasi);
  }
}
