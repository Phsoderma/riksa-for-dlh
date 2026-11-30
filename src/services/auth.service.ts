import { UserRepository } from "@/repositories/user.repository";
import bcrypt from "bcryptjs";
import { UserSessionPayload, signSessionToken } from "@/lib/session";

export interface LoginResult {
  success: boolean;
  user?: UserSessionPayload;
  token?: string;
  error?: "INVALID_CREDENTIALS" | "ACCOUNT_INACTIVE" | "INTERNAL_ERROR";
  message?: string;
}

export class AuthService {
  /**
   * Autentikasi user dengan pengecekan hash password (bcryptjs)
   * dan verifikasi akun aktif (FR-005, AR-02, AR-04).
   */
  static async login(identifier: string, password: string): Promise<LoginResult> {
    if (!identifier || !password) {
      return {
        success: false,
        error: "INVALID_CREDENTIALS",
        message: "Email/Username dan Password wajib diisi.",
      };
    }

    try {
      const user = await UserRepository.findByUsernameOrEmail(identifier.trim());

      if (!user) {
        return {
          success: false,
          error: "INVALID_CREDENTIALS",
          message: "Email/Username atau password salah.",
        };
      }

      // Check password hash using bcryptjs
      const isPasswordValid = await bcrypt.compare(password, user.password);
      if (!isPasswordValid) {
        return {
          success: false,
          error: "INVALID_CREDENTIALS",
          message: "Email/Username atau password salah.",
        };
      }

      // Check if account is active (FR-005: is_active = 0 ditolak saat login)
      if (user.isActive !== 1) {
        return {
          success: false,
          error: "ACCOUNT_INACTIVE",
          message: "Akun Anda telah dinonaktifkan. Silakan hubungi Administrator DLH Kota Bandung.",
        };
      }

      const sessionUser: UserSessionPayload = {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role as "DLH" | "PENGELOLA_SPPG",
        sppgId: user.sppgId,
        firstName: user.firstName,
        lastName: user.lastName,
      };

      // Generate signed JWT token
      const token = await signSessionToken(sessionUser);

      return {
        success: true,
        user: sessionUser,
        token,
      };
    } catch (err) {
      console.error("AuthService login error:", err);
      return {
        success: false,
        error: "INTERNAL_ERROR",
        message: "Terjadi kesalahan internal saat autentikasi.",
      };
    }
  }
}
