"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { ArrowLeft, Pencil, Trash2, Loader2 } from "lucide-react";
import { renameField, deleteField } from "@/lib/actions/fields";

type Field = {
  id: string;
  name: string;
  slug: string;
  type: string;
  contacts: number;
  usedIn: string[];
};

const TYPE: Record<string, string> = {
  text: "Texto",
  number: "Número",
  boolean: "Verdadero / Falso",
  date: "Fecha",
  url: "URL",
  email: "Correo",
};

export function FieldsView({ fields }: { fields: Field[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [confirming, setConfirming] = useState<Field | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const saveName = (f: Field) =>
    start(async () => {
      const r = await renameField(f.id, draft);
      if (r.error) setError(r.error);
      else setEditing(null);
    });

  const remove = (f: Field) =>
    start(async () => {
      const r = await deleteField(f.id);
      if (r.error) setError(r.error);
      setConfirming(null);
    });

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-3xl px-6 py-8">
        <Link href="/dashboard/settings" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Configuración
        </Link>
        <h1 className="mt-3 text-xl font-semibold">Campos de usuario</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Los datos que tus automatizaciones guardan de cada contacto. Renombrar solo cambia el nombre que ves; las automatizaciones siguen funcionando.
        </p>

        {error && <p className="mt-4 rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-500">{error}</p>}

        {fields.length === 0 ? (
          <p className="mt-8 text-sm text-muted-foreground">Todavía no tenés campos de usuario.</p>
        ) : (
          <div className="mt-6 overflow-hidden rounded-lg border border-border">
            <div className="grid grid-cols-[1fr_120px_110px_72px] gap-3 border-b border-border bg-muted/40 px-4 py-2 text-xs font-medium text-muted-foreground">
              <span>Nombre</span>
              <span>Tipo</span>
              <span>Contactos</span>
              <span />
            </div>
            {fields.map((f) => (
              <div key={f.id} className="grid grid-cols-[1fr_120px_110px_72px] items-center gap-3 border-b border-border px-4 py-3 last:border-0">
                <div className="min-w-0">
                  {editing === f.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        saveName(f);
                      }}
                      className="flex gap-2"
                    >
                      <input
                        autoFocus
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={(e) => e.key === "Escape" && setEditing(null)}
                        className="w-full rounded-md border border-border bg-background px-2 py-1 text-sm"
                      />
                      <button type="submit" disabled={pending} className="rounded-md bg-primary px-2 text-xs text-primary-foreground">
                        Guardar
                      </button>
                    </form>
                  ) : (
                    <>
                      <p className="truncate text-sm font-medium">{f.name}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {f.usedIn.length ? `Usado en: ${f.usedIn.join(", ")}` : "No se usa en ninguna automatización"}
                      </p>
                    </>
                  )}
                </div>
                <span className="text-sm text-muted-foreground">{TYPE[f.type] ?? f.type}</span>
                <span className="text-sm text-muted-foreground">{f.contacts}</span>
                <div className="flex justify-end gap-1">
                  <button
                    type="button"
                    title="Renombrar"
                    onClick={() => {
                      setEditing(f.id);
                      setDraft(f.name);
                      setError(null);
                    }}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    title="Eliminar"
                    onClick={() => {
                      setConfirming(f);
                      setError(null);
                    }}
                    className="rounded-md p-1.5 text-muted-foreground hover:bg-red-500/10 hover:text-red-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {confirming && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && setConfirming(null)}>
          <div className="w-full max-w-md rounded-xl border border-border bg-background p-5 shadow-xl">
            <h2 className="text-base font-semibold">¿Eliminar el campo "{confirming.name}"?</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Se borra el dato de {confirming.contacts} {confirming.contacts === 1 ? "contacto" : "contactos"}. No se puede deshacer.
            </p>
            {confirming.usedIn.length > 0 && (
              <p className="mt-3 rounded-md bg-amber-500/10 px-3 py-2 text-sm text-amber-600 dark:text-amber-400">
                Lo usan estas automatizaciones: {confirming.usedIn.join(", ")}. Si lo eliminás, esos pasos dejan de funcionar hasta que elijas otro campo.
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setConfirming(null)} className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-muted">
                Cancelar
              </button>
              <button
                type="button"
                disabled={pending}
                onClick={() => remove(confirming)}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {pending && <Loader2 className="h-4 w-4 animate-spin" />}
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
