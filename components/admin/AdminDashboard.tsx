"use client";

import { useEffect, useState, FormEvent } from "react";
import Link from "next/link";
import { ProjectItem } from "@/data/portfolioData";
import {
    Lock,
    LogOut,
    Plus,
    Pencil,
    Trash2,
    Save,
    X,
    Upload,
    ArrowLeft,
    Eye,
    EyeOff,
    CheckCircle2,
    AlertCircle,
    Radio,
    Image as ImageIcon,
} from "lucide-react";

type AccentKey = "red" | "cyan" | "emerald" | "amber" | "violet";

const ACCENT_OPTIONS: { key: AccentKey; label: string; dot: string; textMatch: string }[] = [
    { key: "red", label: "Rojo", dot: "bg-red-500", textMatch: "text-red-500" },
    { key: "cyan", label: "Cyan", dot: "bg-cyan-400", textMatch: "text-cyan-400" },
    { key: "emerald", label: "Esmeralda", dot: "bg-emerald-400", textMatch: "text-emerald-400" },
    { key: "amber", label: "Ámbar", dot: "bg-amber-400", textMatch: "text-amber-400" },
    { key: "violet", label: "Violeta", dot: "bg-violet-400", textMatch: "text-violet-400" },
];

interface FormState {
    id?: string;
    team: string;
    sport: string;
    venue: string;
    league: string;
    category: string;
    highlight: string;
    description: string;
    tag: string;
    watermark: string;
    previewImage: string;
    image: string;
    accentKey: AccentKey;
    specsText: string;
    deliverablesText: string;
}

const EMPTY_FORM: FormState = {
    team: "",
    sport: "Fútbol Profesional",
    venue: "",
    league: "Liga MX",
    category: "Primera División",
    highlight: "",
    description: "",
    tag: "",
    watermark: "",
    previewImage: "/NECAXA_circuito.webp",
    image: "/NECAXA_Pantalla.jpg",
    accentKey: "red",
    specsText: "Pantallas LED 4K\nCircuito Cerrado HD",
    deliverablesText: "Conmutación en vivo para pantallas del recinto\nMonitoreo técnico multicámara",
};

function detectAccentKey(item: ProjectItem): AccentKey {
    const found = ACCENT_OPTIONS.find((opt) => item.accentColor?.text === opt.textMatch);
    return found ? found.key : "red";
}

function projectToForm(item: ProjectItem): FormState {
    return {
        id: item.id,
        team: item.team,
        sport: item.sport,
        venue: item.venue,
        league: item.league,
        category: item.category,
        highlight: item.highlight,
        description: item.description,
        tag: item.tag,
        watermark: item.watermark,
        previewImage: item.previewImage,
        image: item.image,
        accentKey: detectAccentKey(item),
        specsText: (item.specs || []).join("\n"),
        deliverablesText: (item.deliverables || []).join("\n"),
    };
}

export default function AdminDashboard() {
    const [checkingSession, setCheckingSession] = useState(true);
    const [authenticated, setAuthenticated] = useState(false);
    const [username, setUsername] = useState("admin");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loginError, setLoginError] = useState("");
    const [loggingIn, setLoggingIn] = useState(false);

    const [projects, setProjects] = useState<ProjectItem[]>([]);
    const [loadingProjects, setLoadingProjects] = useState(false);
    const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

    const [isFormOpen, setIsFormOpen] = useState(false);
    const [editingId, setEditingId] = useState<string | null>(null);
    const [form, setForm] = useState<FormState>(EMPTY_FORM);
    const [saving, setSaving] = useState(false);
    const [uploadingField, setUploadingField] = useState<"previewImage" | "image" | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    const loadProjects = async () => {
        setLoadingProjects(true);
        try {
            const res = await fetch("/api/portfolio", { cache: "no-store" });
            if (res.ok) {
                const data = (await res.json()) as ProjectItem[];
                setProjects(data);
            }
        } catch {
            setStatusMsg({ type: "err", text: "No se pudo cargar el portafolio." });
        } finally {
            setLoadingProjects(false);
        }
    };

    useEffect(() => {
        const init = async () => {
            try {
                const res = await fetch("/api/admin/session", { cache: "no-store" });
                if (res.ok) {
                    const data = (await res.json()) as { authenticated: boolean; username?: string };
                    setAuthenticated(data.authenticated);
                    if (data.username) setUsername(data.username);
                    if (data.authenticated) {
                        await loadProjects();
                    }
                }
            } finally {
                setCheckingSession(false);
            }
        };
        init();
    }, []);

    const handleLogin = async (e: FormEvent) => {
        e.preventDefault();
        setLoginError("");
        setLoggingIn(true);
        try {
            const res = await fetch("/api/admin/login", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ username, password }),
            });
            const data = (await res.json()) as { ok?: boolean; error?: string };
            if (!res.ok) {
                setLoginError(data.error || "Credenciales inválidas.");
                return;
            }
            setAuthenticated(true);
            setPassword("");
            await loadProjects();
        } catch {
            setLoginError("Error de conexión al iniciar sesión.");
        } finally {
            setLoggingIn(false);
        }
    };

    const handleLogout = async () => {
        await fetch("/api/admin/logout", { method: "POST" });
        setAuthenticated(false);
        setProjects([]);
        setIsFormOpen(false);
    };

    const openCreate = () => {
        setEditingId(null);
        setForm(EMPTY_FORM);
        setIsFormOpen(true);
        setStatusMsg(null);
    };

    const openEdit = (item: ProjectItem) => {
        setEditingId(item.id);
        setForm(projectToForm(item));
        setIsFormOpen(true);
        setStatusMsg(null);
    };

    const handleImageUpload = async (field: "previewImage" | "image", file: File | undefined) => {
        if (!file) return;
        setUploadingField(field);
        setStatusMsg(null);
        try {
            const fd = new FormData();
            fd.append("file", file);
            const res = await fetch("/api/admin/upload", {
                method: "POST",
                body: fd,
            });
            const data = (await res.json()) as { url?: string; error?: string };
            if (!res.ok || !data.url) {
                setStatusMsg({ type: "err", text: data.error || "No se pudo subir la imagen." });
                return;
            }
            setForm((prev) => ({ ...prev, [field]: data.url! }));
            setStatusMsg({ type: "ok", text: "Imagen subida correctamente." });
        } catch {
            setStatusMsg({ type: "err", text: "Error al subir la imagen." });
        } finally {
            setUploadingField(null);
        }
    };

    const handleSave = async (e: FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setStatusMsg(null);

        const payload = {
            team: form.team,
            sport: form.sport,
            venue: form.venue,
            league: form.league,
            category: form.category,
            highlight: form.highlight,
            description: form.description,
            tag: form.tag || `${form.league} • ${form.venue}`,
            watermark: form.watermark || form.team.toUpperCase(),
            previewImage: form.previewImage,
            image: form.image,
            accentKey: form.accentKey,
            specs: form.specsText
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
            deliverables: form.deliverablesText
                .split("\n")
                .map((s) => s.trim())
                .filter(Boolean),
        };

        try {
            const url = editingId ? `/api/portfolio/${editingId}` : "/api/portfolio";
            const method = editingId ? "PUT" : "POST";
            const res = await fetch(url, {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const data = (await res.json()) as ProjectItem & { error?: string };
            if (!res.ok) {
                setStatusMsg({ type: "err", text: data.error || "No se pudo guardar el proyecto." });
                return;
            }
            await loadProjects();
            setIsFormOpen(false);
            setEditingId(null);
            setStatusMsg({
                type: "ok",
                text: editingId
                    ? `Proyecto "${data.team}" actualizado correctamente.`
                    : `Proyecto "${data.team}" agregado al portafolio.`,
            });
        } catch {
            setStatusMsg({ type: "err", text: "Error de red al guardar el proyecto." });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (item: ProjectItem) => {
        if (!window.confirm(`¿Seguro que deseas eliminar "${item.team}" del portafolio?`)) {
            return;
        }
        setDeletingId(item.id);
        setStatusMsg(null);
        try {
            const res = await fetch(`/api/portfolio/${item.id}`, { method: "DELETE" });
            if (!res.ok) {
                const data = (await res.json()) as { error?: string };
                setStatusMsg({ type: "err", text: data.error || "No se pudo eliminar." });
                return;
            }
            await loadProjects();
            setStatusMsg({ type: "ok", text: `Proyecto "${item.team}" eliminado.` });
        } catch {
            setStatusMsg({ type: "err", text: "Error al eliminar el proyecto." });
        } finally {
            setDeletingId(null);
        }
    };

    if (checkingSession) {
        return (
            <div className="min-h-screen bg-zinc-950 text-zinc-100 flex items-center justify-center">
                <div className="flex items-center gap-3 text-sm text-zinc-400">
                    <Radio className="w-5 h-5 text-red-500 animate-pulse" />
                    Verificando sesión de administrador...
                </div>
            </div>
        );
    }

    if (!authenticated) {
        return (
            <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-4 relative overflow-hidden">
                <div className="absolute top-1/4 -left-32 w-80 h-80 bg-red-600/10 rounded-full blur-[120px] pointer-events-none" />
                <div className="absolute bottom-1/4 -right-32 w-80 h-80 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />

                <div className="w-full max-w-md bg-zinc-900/90 border border-zinc-800 rounded-3xl p-8 shadow-2xl relative z-10">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-red-600/15 border border-red-500/30 flex items-center justify-center">
                                <Lock className="w-5 h-5 text-red-500" />
                            </div>
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-widest text-red-500">
                                    Machine PA • CMS
                                </p>
                                <h1 className="text-xl font-black text-white">Panel Administrador</h1>
                            </div>
                        </div>
                        <Link
                            href="/"
                            className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            Sitio
                        </Link>
                    </div>

                    <div className="w-full h-1 mb-6 rounded-full bg-gradient-to-r from-gray-300 via-yellow-400 via-cyan-400 via-green-500 via-fuchsia-500 via-red-600 to-blue-700 opacity-80" />

                    {loginError && (
                        <div className="mb-5 p-3.5 rounded-xl bg-red-950/60 border border-red-800 text-red-200 text-xs flex items-center gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
                            <span>{loginError}</span>
                        </div>
                    )}

                    <form onSubmit={handleLogin} className="space-y-4">
                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                                Usuario
                            </label>
                            <input
                                type="text"
                                required
                                value={username}
                                onChange={(e) => setUsername(e.target.value)}
                                className="w-full px-4 py-3 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-red-500 focus:outline-none text-sm text-white"
                                placeholder="admin"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400 mb-1.5">
                                Contraseña
                            </label>
                            <div className="relative">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    required
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="w-full px-4 py-3 pr-11 rounded-xl bg-zinc-950 border border-zinc-800 focus:border-red-500 focus:outline-none text-sm text-white"
                                    placeholder="••••••••••••"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                                >
                                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                                </button>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={loggingIn}
                            className="w-full py-3.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white font-bold text-sm transition-all shadow-lg shadow-red-600/25 cursor-pointer"
                        >
                            {loggingIn ? "Ingresando..." : "Iniciar Sesión"}
                        </button>
                    </form>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-zinc-950 text-zinc-100">
            {/* BARRA SUPERIOR ADMIN */}
            <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur-md border-b border-zinc-800">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <div className="bg-zinc-900 px-2.5 py-1.5 rounded-xl border border-zinc-800">
                            <img src="/logo.jpg" alt="Machine PA" className="h-8 w-auto object-contain" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                <span className="text-[11px] font-bold uppercase tracking-wider text-zinc-400">
                                    Sesión activa: {username}
                                </span>
                            </div>
                            <h1 className="text-base sm:text-lg font-black text-white">
                                Administrador de Portafolio
                            </h1>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        <Link
                            href="/#portafolio"
                            className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-300 hover:text-white flex items-center gap-1.5 transition-colors"
                        >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Ver Portafolio</span>
                        </Link>
                        <button
                            onClick={openCreate}
                            className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-red-600/25 transition-colors cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            Nuevo Proyecto
                        </button>
                        <button
                            onClick={handleLogout}
                            className="px-3.5 py-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-red-400 flex items-center gap-1.5 transition-colors cursor-pointer"
                            title="Cerrar sesión"
                        >
                            <LogOut className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Salir</span>
                        </button>
                    </div>
                </div>
                <div className="w-full h-[2px] bg-gradient-to-r from-gray-300 via-yellow-400 via-cyan-400 via-green-500 via-fuchsia-500 via-red-600 to-blue-700 opacity-75" />
            </header>

            <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {statusMsg && (
                    <div
                        className={`mb-6 p-4 rounded-2xl border text-sm flex items-center justify-between gap-3 ${
                            statusMsg.type === "ok"
                                ? "bg-emerald-950/40 border-emerald-800 text-emerald-200"
                                : "bg-red-950/40 border-red-800 text-red-200"
                        }`}
                    >
                        <div className="flex items-center gap-2.5">
                            {statusMsg.type === "ok" ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : (
                                <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                            )}
                            <span>{statusMsg.text}</span>
                        </div>
                        <button onClick={() => setStatusMsg(null)} className="text-zinc-400 hover:text-white">
                            <X className="w-4 h-4" />
                        </button>
                    </div>
                )}

                {loadingProjects ? (
                    <div className="py-20 text-center text-sm text-zinc-400">Cargando proyectos...</div>
                ) : projects.length === 0 ? (
                    <div className="py-20 text-center bg-zinc-900/50 border border-zinc-800 rounded-3xl">
                        <p className="text-zinc-400 text-sm mb-4">No hay proyectos registrados en el portafolio.</p>
                        <button
                            onClick={openCreate}
                            className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold"
                        >
                            Agregar primer proyecto
                        </button>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {projects.map((item) => (
                            <div
                                key={item.id}
                                className="bg-zinc-900/80 border border-zinc-800 rounded-3xl overflow-hidden flex flex-col justify-between shadow-xl"
                            >
                                <div>
                                    <div className="relative h-44 bg-zinc-950 overflow-hidden border-b border-zinc-800">
                                        <img
                                            src={item.previewImage}
                                            alt={item.team}
                                            className="w-full h-full object-cover object-center"
                                        />
                                        <div className="absolute top-3 left-3">
                                            <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold border uppercase ${item.accentColor.badge}`}>
                                                {item.tag}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="p-5">
                                        <div className="flex items-center justify-between text-[11px] mb-1">
                                            <span className={`font-bold uppercase ${item.accentColor.text}`}>
                                                {item.sport}
                                            </span>
                                            <span className="text-zinc-500">{item.league}</span>
                                        </div>
                                        <h2 className="text-lg font-black text-white mb-1">{item.team}</h2>
                                        <p className="text-xs text-zinc-400 font-mono mb-3">{item.venue}</p>
                                        <p className="text-xs text-zinc-300 line-clamp-3 mb-4">{item.description}</p>

                                        <div className="flex flex-wrap gap-1.5">
                                            {item.specs.slice(0, 4).map((spec, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-2 py-0.5 rounded-md bg-zinc-950 border border-zinc-800 text-[10px] text-zinc-300"
                                                >
                                                    {spec}
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div className="p-4 pt-0 flex items-center gap-2">
                                    <button
                                        onClick={() => openEdit(item)}
                                        className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                        <Pencil className="w-3.5 h-3.5" />
                                        Editar
                                    </button>
                                    <button
                                        onClick={() => handleDelete(item)}
                                        disabled={deletingId === item.id}
                                        className="py-2.5 px-3 rounded-xl bg-red-950/60 hover:bg-red-900/80 border border-red-800/70 text-red-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        Eliminar
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </main>

            {/* MODAL CREAR / EDITAR PROYECTO */}
            {isFormOpen && (
                <div
                    className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
                    onClick={() => setIsFormOpen(false)}
                >
                    <div
                        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto bg-zinc-900 border border-zinc-800 rounded-3xl p-6 sm:p-8 shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between mb-6 pb-4 border-b border-zinc-800">
                            <div>
                                <p className="text-[11px] font-bold uppercase tracking-widest text-red-500">
                                    {editingId ? "Editar proyecto existente" : "Nuevo proyecto"}
                                </p>
                                <h2 className="text-xl sm:text-2xl font-black text-white">
                                    {editingId ? form.team : "Agregar al Portafolio"}
                                </h2>
                            </div>
                            <button
                                onClick={() => setIsFormOpen(false)}
                                className="p-2 rounded-full bg-zinc-800 text-zinc-400 hover:text-white"
                            >
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <form onSubmit={handleSave} className="space-y-5">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1.5">
                                        Nombre del Equipo / Cliente *
                                    </label>
                                    <input
                                        type="text"
                                        required
                                        value={form.team}
                                        onChange={(e) => setForm({ ...form, team: e.target.value })}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 focus:outline-none"
                                        placeholder="Ej. Club Necaxa"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1.5">
                                        Deporte / Giro
                                    </label>
                                    <input
                                        type="text"
                                        value={form.sport}
                                        onChange={(e) => setForm({ ...form, sport: e.target.value })}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 focus:outline-none"
                                        placeholder="Ej. Fútbol Profesional"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1.5">
                                        Liga / Evento
                                    </label>
                                    <input
                                        type="text"
                                        value={form.league}
                                        onChange={(e) => setForm({ ...form, league: e.target.value })}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 focus:outline-none"
                                        placeholder="Ej. Liga MX"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1.5">
                                        Recinto / Sede
                                    </label>
                                    <input
                                        type="text"
                                        value={form.venue}
                                        onChange={(e) => setForm({ ...form, venue: e.target.value })}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 focus:outline-none"
                                        placeholder="Ej. Estadio Victoria • Aguascalientes"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1.5">
                                        Etiqueta Superior (Badge)
                                    </label>
                                    <input
                                        type="text"
                                        value={form.tag}
                                        onChange={(e) => setForm({ ...form, tag: e.target.value })}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 focus:outline-none"
                                        placeholder="Ej. Liga MX • Estadio Victoria"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1.5">
                                        Marca de Agua
                                    </label>
                                    <input
                                        type="text"
                                        value={form.watermark}
                                        onChange={(e) => setForm({ ...form, watermark: e.target.value })}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 focus:outline-none"
                                        placeholder="Ej. NECAXA"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-zinc-400 uppercase mb-1.5">
                                    Descripción del Proyecto *
                                </label>
                                <textarea
                                    required
                                    rows={3}
                                    value={form.description}
                                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm text-white focus:border-red-500 focus:outline-none"
                                    placeholder="Describe el alcance técnico y operación realizada..."
                                />
                            </div>

                            {/* COLOR DE ACENTO */}
                            <div>
                                <label className="block text-xs font-bold text-zinc-400 uppercase mb-2">
                                    Color de Acento
                                </label>
                                <div className="flex flex-wrap gap-2">
                                    {ACCENT_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            onClick={() => setForm({ ...form, accentKey: opt.key })}
                                            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-2 cursor-pointer transition-all ${
                                                form.accentKey === opt.key
                                                    ? "bg-zinc-800 border-white text-white"
                                                    : "bg-zinc-950 border-zinc-800 text-zinc-400 hover:border-zinc-600"
                                            }`}
                                        >
                                            <span className={`w-2.5 h-2.5 rounded-full ${opt.dot}`} />
                                            {opt.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* IMÁGENES (CIRCUITO Y PANTALLA) */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2">
                                    <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                                        <ImageIcon className="w-3.5 h-3.5 text-cyan-400" />
                                        Imagen Vista Previa (Circuito)
                                    </label>
                                    <input
                                        type="text"
                                        value={form.previewImage}
                                        onChange={(e) => setForm({ ...form, previewImage: e.target.value })}
                                        className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white"
                                        placeholder="/portfolio/mi-imagen.jpg"
                                    />
                                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-white cursor-pointer">
                                        <Upload className="w-3.5 h-3.5" />
                                        {uploadingField === "previewImage" ? "Subiendo..." : "Subir archivo"}
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            className="hidden"
                                            onChange={(e) => handleImageUpload("previewImage", e.target.files?.[0])}
                                        />
                                    </label>
                                </div>

                                <div className="p-3.5 rounded-2xl bg-zinc-950 border border-zinc-800 space-y-2">
                                    <label className="text-xs font-bold text-zinc-300 flex items-center gap-1.5">
                                        <ImageIcon className="w-3.5 h-3.5 text-red-400" />
                                        Imagen Modal (Pantalla)
                                    </label>
                                    <input
                                        type="text"
                                        value={form.image}
                                        onChange={(e) => setForm({ ...form, image: e.target.value })}
                                        className="w-full px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 text-xs text-white"
                                        placeholder="/portfolio/mi-pantalla.jpg"
                                    />
                                    <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-[11px] font-semibold text-white cursor-pointer">
                                        <Upload className="w-3.5 h-3.5" />
                                        {uploadingField === "image" ? "Subiendo..." : "Subir archivo"}
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            className="hidden"
                                            onChange={(e) => handleImageUpload("image", e.target.files?.[0])}
                                        />
                                    </label>
                                </div>
                            </div>

                            {/* SPECS Y DELIVERABLES */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1.5">
                                        Equipamiento / Specs (uno por línea)
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={form.specsText}
                                        onChange={(e) => setForm({ ...form, specsText: e.target.value })}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:border-red-500 focus:outline-none font-mono"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-zinc-400 uppercase mb-1.5">
                                        Cobertura & Entregables (uno por línea)
                                    </label>
                                    <textarea
                                        rows={4}
                                        value={form.deliverablesText}
                                        onChange={(e) => setForm({ ...form, deliverablesText: e.target.value })}
                                        className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-white focus:border-red-500 focus:outline-none"
                                    />
                                </div>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-zinc-800">
                                <button
                                    type="button"
                                    onClick={() => setIsFormOpen(false)}
                                    className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs font-bold text-zinc-300 cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-red-600/25 cursor-pointer"
                                >
                                    <Save className="w-4 h-4" />
                                    {saving ? "Guardando..." : editingId ? "Guardar Cambios" : "Crear Proyecto"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
