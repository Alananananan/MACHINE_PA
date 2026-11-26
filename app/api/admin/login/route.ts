import { NextResponse } from "next/server";
import { createSessionToken, getSessionCookieConfig, verifyCredentials } from "@/lib/auth";

export async function POST(request: Request) {
    try {
        const body = (await request.json()) as { username?: string; password?: string };
        const username = body.username ?? "";
        const password = body.password ?? "";

        if (!verifyCredentials(username, password)) {
            return NextResponse.json(
                { error: "Usuario o contraseña incorrectos." },
                { status: 401 }
            );
        }

        const token = createSessionToken(username.trim());
        const response = NextResponse.json({ ok: true, username: username.trim() });
        response.cookies.set(getSessionCookieConfig(token));
        return response;
    } catch {
        return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
    }
}
