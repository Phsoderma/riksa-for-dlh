import { UserRepository } from "@/repositories/user.repository";
import { UserContext } from "@/services/sppg.service";
import bcrypt from "bcryptjs";

export class UserAccountService {
  /**
   * Mengambil daftar seluruh akun pengelola SPPG (API-014).
   * Hak akses: khusus DLH (AR-04).
   */
  static async getPengelolaList(user: UserContext, search?: string, statusFilter?: string) {
    if (user.role !== "DLH") {
      throw new Error("FORBIDDEN_ROLE");
    }
    return UserRepository.findManyPengelola(search, statusFilter);
  }

  /**
   * Membuat akun PENGELOLA_SPPG baru (API-013).
   * Hak akses: khusus DLH (FR-005, AR-04).
   */
  static async createPengelola(
    user: UserContext,
    payload: {
      username: string;
      email: string;
      password: string;
      firstName: string;
      lastName?: string;
      sppgId: number;
    }
  ) {
    if (user.role !== "DLH") {
      throw new Error("FORBIDDEN_ROLE");
    }

    if (!payload.username || !payload.email || !payload.password || !payload.sppgId) {
      throw new Error("VALIDATION_ERROR");
    }

    const existing = await UserRepository.findByUsernameOrEmail(payload.username);
    if (existing) {
      throw new Error("USERNAME_ALREADY_EXISTS");
    }

    const existingEmail = await UserRepository.findByUsernameOrEmail(payload.email);
    if (existingEmail) {
      throw new Error("EMAIL_ALREADY_EXISTS");
    }

    const existingSppgOwner = await UserRepository.findPengelolaBySppgId(Number(payload.sppgId));
    if (existingSppgOwner) {
      throw new Error("SPPG_ALREADY_HAS_PENGELOLA");
    }

    const hashedPassword = await bcrypt.hash(payload.password, 10);

    return UserRepository.createPengelola({
      username: payload.username.trim(),
      email: payload.email.trim(),
      password: hashedPassword,
      firstName: payload.firstName.trim(),
      lastName: payload.lastName?.trim(),
      sppgId: Number(payload.sppgId),
    });
  }

  /**
   * Mengubah informasi akun pengelola (API-017).
   * Hak akses: khusus DLH (FR-005, AR-04).
   */
  static async updatePengelola(
    user: UserContext,
    targetUserId: number,
    payload: {
      firstName?: string;
      lastName?: string;
      sppgId?: number;
      password?: string;
    }
  ) {
    if (user.role !== "DLH") {
      throw new Error("FORBIDDEN_ROLE");
    }

    const existing = await UserRepository.findById(targetUserId);
    if (!existing || existing.role !== "PENGELOLA_SPPG") {
      throw new Error("NOT_FOUND");
    }

    if (payload.sppgId) {
      const existingSppgOwner = await UserRepository.findPengelolaBySppgId(Number(payload.sppgId));
      if (existingSppgOwner && existingSppgOwner.id !== targetUserId) {
        throw new Error("SPPG_ALREADY_HAS_PENGELOLA");
      }
    }

    let hashedPassword: string | undefined = undefined;
    if (payload.password) {
      hashedPassword = await bcrypt.hash(payload.password, 10);
    }

    return UserRepository.updatePengelola(targetUserId, {
      firstName: payload.firstName,
      lastName: payload.lastName,
      sppgId: payload.sppgId ? Number(payload.sppgId) : undefined,
      password: hashedPassword,
    });
  }

  /**
   * Mengaktifkan / menonaktifkan akun pengelola (API-015).
   * Hak akses: khusus DLH (FR-005, AR-04).
   */
  static async toggleStatus(user: UserContext, targetUserId: number, isActive: number) {
    if (user.role !== "DLH") {
      throw new Error("FORBIDDEN_ROLE");
    }

    const existing = await UserRepository.findById(targetUserId);
    if (!existing || existing.role !== "PENGELOLA_SPPG") {
      throw new Error("NOT_FOUND");
    }

    return UserRepository.updateStatus(targetUserId, isActive === 1 ? 1 : 0);
  }

  /**
   * Menghapus akun pengelola SPPG.
   * Hak akses: khusus DLH (AR-04), hanya untuk role PENGELOLA_SPPG.
   */
  static async deletePengelola(user: UserContext, targetUserId: number) {
    if (user.role !== "DLH") {
      throw new Error("FORBIDDEN_ROLE");
    }

    const existing = await UserRepository.findById(targetUserId);
    if (!existing || existing.role !== "PENGELOLA_SPPG") {
      throw new Error("NOT_FOUND");
    }

    return UserRepository.deletePengelola(targetUserId);
  }
}
