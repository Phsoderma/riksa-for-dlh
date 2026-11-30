import { SppgRepository, SppgListFilter, SppgListResult } from "@/repositories/sppg.repository";

export interface UserContext {
  userId: number;
  role: string;
  sppgId: number | null;
}

export class SppgService {
  /**
   * Mengambil daftar seluruh SPPG dengan pencarian & paginasi (API-002).
   * Khusus role 'DLH' (AR-04).
   */
  static async getSppgList(user: UserContext, filters: SppgListFilter): Promise<SppgListResult> {
    if (user.role !== "DLH") {
      throw new Error("FORBIDDEN_ROLE");
    }
    return SppgRepository.findManyPaginated(filters);
  }

  /**
   * Mengambil detail profil dan data terkait SPPG (API-003).
   * Otorisasi: DLH (semua SPPG) atau PENGELOLA_SPPG (SPPG miliknya sendiri, AR-04).
   */
  static async getSppgDetail(user: UserContext, sppgId: number) {
    if (user.role === "PENGELOLA_SPPG" && user.sppgId !== sppgId) {
      throw new Error("FORBIDDEN_SCOPE");
    }

    const sppg = await SppgRepository.findById(sppgId);
    if (!sppg) {
      throw new Error("NOT_FOUND");
    }
    return sppg;
  }

  /**
   * Memperbarui profil SPPG (API-004).
   * Otorisasi: DLH (semua SPPG) atau PENGELOLA_SPPG (SPPG miliknya sendiri, AR-04).
   */
  static async updateSppgProfile(
    user: UserContext,
    sppgId: number,
    data: {
      namaSppg?: string;
      alamat?: string;
      luasArea?: number | string;
      jumlahPenerimaManfaat?: number;
    }
  ) {
    if (user.role === "PENGELOLA_SPPG" && user.sppgId !== sppgId) {
      throw new Error("FORBIDDEN_SCOPE");
    }

    if (data.luasArea !== undefined && Number(data.luasArea) < 0) {
      throw new Error("INVALID_LUAS_AREA");
    }

    if (data.jumlahPenerimaManfaat !== undefined && Number(data.jumlahPenerimaManfaat) < 0) {
      throw new Error("INVALID_PENERIMA_MANFAAT");
    }

    return SppgRepository.update(sppgId, data);
  }
}
