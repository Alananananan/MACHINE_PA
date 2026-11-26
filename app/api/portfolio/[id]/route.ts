import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { ACCENT_PRESETS, readPortfolio, writePortfolio } from "@/lib/portfolioStore";
import { ProjectItem } from "@/data/portfolioData";

export async function PUT(
    request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const session = await getAdminSession();
    if (!session.authenticated) {
        return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    try {
        const { id } = await context.params;
        const body = (await request.json()) as Partial<ProjectItem> & { accentKey?: string };
        const items = await readPortfolio();
        const idx = items.findIndex((p) => p.id === id);

        if (idx === -1) {
            return NextResponse.json({ error: "Proyecto no encontrado." }, { status: 404 });
        }

        const existing = items[idx];
        const accentColor =
            (body.accentKey && ACCENT_PRESETS[body.accentKey]) ||
            body.accentColor ||
            existing.accentColor;

        const updated: ProjectItem = {
            ...existing,
            team: body.team !== undefined ? body.team.trim() : existing.team,
            sport: body.sport !== undefined ? body.sport.trim() : existing.sport,
            venue: body.venue !== undefined ? body.venue.trim() : existing.venue,
            league: body.league !== undefined ? body.league.trim() : existing.league,
            category: body.category !== undefined ? body.category.trim() : existing.category,
            highlight: body.highlight !== undefined ? body.highlight.trim() : existing.highlight,
            description: body.description !== undefined ? body.description.trim() : existing.description,
            tag: body.tag !== undefined ? body.tag.trim() : existing.tag,
            watermark: body.watermark !== undefined ? body.watermark.trim() : existing.watermark,
            previewImage: body.previewImage !== undefined ? body.previewImage.trim() : existing.previewImage,
            image: body.image !== undefined ? body.image.trim() : existing.image,
            accentColor,
            specs: Array.isArray(body.specs) ? body.specs.filter(Boolean) : existing.specs,
            deliverables: Array.isArray(body.deliverables) ? body.deliverables.filter(Boolean) : existing.deliverables,
        };

        items[idx] = updated;
        await writePortfolio(items);

        return NextResponse.json(updated);
    } catch {
        return NextResponse.json({ error: "Error al actualizar el proyecto." }, { status: 400 });
    }
}

export async function DELETE(
    _request: Request,
    context: { params: Promise<{ id: string }> }
) {
    const session = await getAdminSession();
    if (!session.authenticated) {
        return NextResponse.json({ error: "No autorizado." }, { status: 401 });
    }

    const { id } = await context.params;
    const items = await readPortfolio();
    const filtered = items.filter((p) => p.id !== id);

    if (filtered.length === items.length) {
        return NextResponse.json({ error: "Proyecto no encontrado." }, { status: 404 });
    }

    await writePortfolio(filtered);
    return NextResponse.json({ ok: true, id });
}
