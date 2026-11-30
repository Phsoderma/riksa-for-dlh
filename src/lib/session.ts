import { SignJWT, jwtVerify } from "jose";

export interface UserSessionPayload {
  id: number;
  username: string;
  email: string;
  role: "DLH" | "PENGELOLA_SPPG";
  sppgId: number | null;
  firstName: string;
  lastName: string | null;
  [key: string]: unknown;
}

const JWT_SECRET_STRING = process.env.JWT_SECRET || "riksa-dlh-bandung-super-secret-key-2026-sisi-timur";
const SECRET_KEY = new TextEncoder().encode(JWT_SECRET_STRING);

export const SESSION_COOKIE_NAME = "riksa_auth_token";

/**
 * Sign JWT token with 1 day expiration
 */
export async function signSessionToken(payload: UserSessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("24h")
    .sign(SECRET_KEY);
}

/**
 * Verify and decode JWT token
 */
export async function verifySessionToken(token: string): Promise<UserSessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SECRET_KEY, {
      algorithms: ["HS256"],
    });
    return payload as unknown as UserSessionPayload;
  } catch {
    return null;
  }
}
