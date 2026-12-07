import { NextResponse } from "next/server";
import { getWorkspace } from "@/lib/workspace";
import { sendNotification } from "@/lib/notify";

/** "Enviar notificación de prueba" in Settings → Notificaciones. */
export async function POST() {
  const { workspace } = await getWorkspace();
  try {
    await sendNotification(workspace.id, "Las notificaciones de ZernFlow funcionan ✅", { title: "Prueba de ZernFlow" });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "No se pudo enviar" }, { status: 502 });
  }
}
