import crypto from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "machine_admin_session";
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 horas

function getSecret(): string {
    return process.env.ADMIN_SESSION_SECRET || "machine_pa_default_dev_secret_2026";
}

function getExpectedCredentials() {
    return {
        username: process.env.ADMIN_USERNAME || "admin",
        password: process.env.ADMIN_PASSWORD || "MachineAdmin2026!",
    };
}

function safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

function signPayload(payloadB64: string): string {
    return crypto
        .createHmac("sha256", getSecret())
        .update(payloadB64)
        .digest("base64url");
}

export function verifyCredentials(username: string, password: string): boolean {
    const expected = getExpectedCredentials();
    return safeEqual(username.trim(), expected.username) && safeEqual(password, expected.password);
}

export function createSessionToken(username: string): string {
    const payload = {
        sub: username,
        exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS,
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
    const sig = signPayload(payloadB64);
    return `${payloadB64}.${sig}`;
}

export function verifySessionToken(token: string | undefined): { valid: boolean; username?: string } {
    if (!token) return { valid: false };
    const parts = token.split(".");
    if (parts.length !== 2) return { valid: false };

    const [payloadB64, sig] = parts;
    const expectedSig = signPayload(payloadB64);
    if (!safeEqual(sig, expectedSig)) return { valid: false };

    try {
        const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
            sub?: string;
            exp?: number;
        };
        if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) {
            return { valid: false };
        }
        return { valid: true, username: parsed.sub };
    } catch {
        return { valid: false };
    }
}

export async function getAdminSession(): Promise<{ authenticated: boolean; username?: string }> {
    const cookieStore = await cookies();
    const token = cookieStore.get(COOKIE_NAME)?.value;
    const result = verifySessionToken(token);
    return { authenticated: result.valid, username: result.username };
}

export function getSessionCookieConfig(token: string) {
    return {
        name: COOKIE_NAME,
        value: token,
        httpOnly: true,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: SESSION_TTL_SECONDS,
    };
}

export function getClearCookieConfig() {
    return {
        name: COOKIE_NAME,
        value: "",
        httpOnly: true,
        sameSite: "lax" as const,
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 0,
    };
}
