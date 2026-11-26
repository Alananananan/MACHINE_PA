import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";

const ALLOWED_TYPES: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
};

const MAX_BYTES = 8 * 1024 * 1024; // 8 MB

export async function POST(request: Request) {
    const session = await getAdminSession();
    if (!session.authenticated) {
        return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    try {
        const formData = await request.formData();
        const file = formData.get("file");

        if (!(file instanceof File)) {
            return NextResponse.json({ error: "No se recibió ningún archivo." }, { status: 400 });
        }

        const ext = ALLOWED_TYPES[file.type];
        if (!ext) {
            return NextResponse.json(
                { error: "Formato no permitido. Usa JPG, PNG o WEBP." },
                { status: 400 }
            );
        }

        if (file.size > MAX_BYTES) {
            return NextResponse.json(
                { error: "La imagen excede el límite de 8 MB." },
                { status: 400 }
            );
        }

        const baseName = file.name
            .replace(/\.[^/.]+$/, "")
            .toLowerCase()
            .replace(/[^a-z0-9_-]+/g, "-")
            .replace(/^-+|-+$/g, "") || "proyecto";

        const fileName = `${baseName}-${Date.now()}${ext}`;
        const uploadDir = path.join(process.cwd(), "public", "portfolio");
        await fs.mkdir(uploadDir, { recursive: true });

        const buffer = Buffer.from(await file.arrayBuffer());
        await fs.writeFile(path.join(uploadDir, fileName), buffer);

        return NextResponse.json({ url: `/portfolio/${fileName}` }, { status: 201 });
    } catch {
        return NextResponse.json({ error: "Error al subir la imagen." }, { status: 500 });
    }
}
