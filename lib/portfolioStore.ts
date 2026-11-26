import fs from "node:fs/promises";
import path from "node:path";
import { ProjectItem, projectsData } from "@/data/portfolioData";

const DATA_FILE = path.join(process.cwd(), "data", "portfolio.json");

export const ACCENT_PRESETS: Record<string, ProjectItem["accentColor"]> = {
    red: {
        text: "text-red-500",
        border: "hover:border-red-500/60",
        bg: "bg-red-500/10",
        glow: "from-red-600/20 via-red-500/5 to-transparent",
        badge: "bg-red-950/80 border-red-800/80 text-red-300",
    },
    cyan: {
        text: "text-cyan-400",
        border: "hover:border-cyan-500/60",
        bg: "bg-cyan-500/10",
        glow: "from-cyan-600/20 via-cyan-500/5 to-transparent",
        badge: "bg-cyan-950/80 border-cyan-800/80 text-cyan-300",
    },
    emerald: {
        text: "text-emerald-400",
        border: "hover:border-emerald-500/60",
        bg: "bg-emerald-500/10",
        glow: "from-emerald-600/20 via-emerald-500/5 to-transparent",
        badge: "bg-emerald-950/80 border-emerald-800/80 text-emerald-300",
    },
    amber: {
        text: "text-amber-400",
        border: "hover:border-amber-500/60",
        bg: "bg-amber-500/10",
        glow: "from-amber-600/20 via-amber-500/5 to-transparent",
        badge: "bg-amber-950/80 border-amber-800/80 text-amber-300",
    },
    violet: {
        text: "text-violet-400",
        border: "hover:border-violet-500/60",
        bg: "bg-violet-500/10",
        glow: "from-violet-600/20 via-violet-500/5 to-transparent",
        badge: "bg-violet-950/80 border-violet-800/80 text-violet-300",
    },
};

export async function readPortfolio(): Promise<ProjectItem[]> {
    try {
        const raw = await fs.readFile(DATA_FILE, "utf8");
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
            return parsed as ProjectItem[];
        }
        return projectsData;
    } catch {
        await writePortfolio(projectsData);
        return projectsData;
    }
}

export async function writePortfolio(items: ProjectItem[]): Promise<void> {
    await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(items, null, 2), "utf8");
}

export function slugifyId(text: string): string {
    return text
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "") || `proyecto-${Date.now()}`;
}
