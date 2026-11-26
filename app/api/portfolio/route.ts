import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { ACCENT_PRESETS, readPortfolio, slugifyId, writePortfolio } from "@/lib/portfolioStore";
import { ProjectItem } from "@/data/portfolioData";

export async function GET() {
    const items = await readPortfolio();
    return NextResponse.json(items, {
        headers: { "Cache-Control": "no-store" },
    });
}

export async function POST(request: Request) {
    const session = await getAdminSession();
    if (!session.authenticated) {
        return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    try {
        const body = (await request.json()) as Partial<ProjectItem> & { accentKey?: string };
        const team = (body.team || "").trim();
        if (!team) {
            return NextResponse.json(
                { error: "El nombre del equipo o proyecto es obligatorio." },
                { status: 400 }
            );
        }

        const items = await readPortfolio();
        let id = body.id ? slugifyId(body.id) : slugifyId(team);
        if (items.some((p) => p.id === id)) {
            id = `${id}-${Date.now().toString().slice(-4)}`;
        }

        const accentColor =
            (body.accentKey && ACCENT_PRESETS[body.accentKey]) ||
            body.accentColor ||
            ACCENT_PRESETS.red;

        const newItem: ProjectItem = {
            id,
            team,
            sport: (body.sport || "Producción Audiovisual").trim(),
            venue: (body.venue || "Aguascalientes, México").trim(),
            league: (body.league || "Evento Especial").trim(),
            category: (body.category || "Broadcast").trim(),
            highlight: (body.highlight || "Producción Integral en Vivo").trim(),
            description: (body.description || "").trim(),
            tag: (body.tag || `${body.league || "Broadcast"} • ${body.venue || ""}`).trim(),
            watermark: (body.watermark || team.toUpperCase()).trim(),
            previewImage: (body.previewImage || "/NECAXA_circuito.webp").trim(),
            image: (body.image || body.previewImage || "/NECAXA_Pantalla.jpg").trim(),
            accentColor,
            specs: Array.isArray(body.specs) ? body.specs.filter(Boolean) : [],
            deliverables: Array.isArray(body.deliverables) ? body.deliverables.filter(Boolean) : [],
        };

        items.push(newItem);
        await writePortfolio(items);

        return NextResponse.json(newItem, { status: 201 });
    } catch {
        return NextResponse.json({ error: "Error al crear el proyecto." }, { status: 400 });
    }
}
