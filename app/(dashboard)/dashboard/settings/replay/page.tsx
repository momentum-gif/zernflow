"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";

type Row = { who: string; text: string; at: string; answered: boolean; event: string };

/**
 * One-off tool: run the active automation for comments that arrived before it
 * was switched on. Not a ManyChat feature; approved by the owner as an exception.
 */
export default function ReplayPage() {
  const [users, setUsers] = useState("");
  const [plan, setPlan] = useState<Row[] | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run(apply: boolean) {
    setBusy(true);
    setError(null);
    setDone(null);
    const q = new URLSearchParams({ users });
    if (apply) q.set("apply", "1");
    const r = await fetch(`/api/v1/channels/webhook-replay?${q}`, { method: "POST" }).catch(() => null);
    const j = r ? await r.json().catch(() => null) : null;
    setBusy(false);
    if (!r?.ok || !j) {
      setError(j?.error ?? "No se pudo consultar");
      return;
    }
    setPlan(j.plan ?? []);
    if (apply) {
      const sent = (j.results ?? []).filter((x: { status: number }) => x.status < 300).length;
      setDone(`Listo: ${sent} comentario(s) procesado(s) con la automatización activa.`);
    }
  }

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-2xl px-4 py-8 md:px-6">
        <Link href="/dashboard/settings" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Configuración
        </Link>
        <h1 className="mt-3 text-xl font-semibold">Procesar comentarios anteriores</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Para comentarios que llegaron antes de activar una automatización. Solo de los últimos 7 días (límite de Meta).
        </p>
        <label className="mt-6 block text-sm font-medium">Usuarios de Instagram (separados por coma)</label>
        <input
          value={users}
          onChange={(e) => setUsers(e.target.value)}
          placeholder="usuario1, usuario2"
          className="mt-1 w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
        />
        <div className="mt-3 flex gap-2">
          <button
            type="button"
            disabled={busy || !users.trim()}
            onClick={() => run(false)}
            className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted disabled:opacity-50"
          >
            Buscar comentarios
          </button>
          {plan && plan.some((p) => !p.answered) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => run(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Enviar automatización
            </button>
          )}
        </div>
        {error && <p className="mt-3 text-sm text-red-500">{error}</p>}
        {done && <p className="mt-3 text-sm text-emerald-600">{done}</p>}
        {plan && (
          <div className="mt-5 space-y-2">
            {plan.length === 0 && <p className="text-sm text-muted-foreground">No encontré comentarios de esos usuarios en los últimos 7 días.</p>}
            {plan.map((p, i) => (
              <div key={i} className="rounded-lg border border-border p-3 text-sm">
                <p className="font-medium">@{p.who}</p>
                <p className="text-muted-foreground">&quot;{p.text}&quot; · {p.at ? new Date(p.at).toLocaleString() : ""}</p>
                <p className={p.answered ? "text-amber-600" : "text-emerald-600"}>
                  {p.answered ? "Ya le escribiste después de este comentario: no se reenvía" : "Se le enviará la automatización activa"}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
