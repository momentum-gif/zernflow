import { createHash } from "crypto";

/**
 * "Notificar a los asignados" (ManyChat). ManyChat pushes to its own mobile app;
 * ZernFlow pushes to the free ntfy app (ntfy.sh): the owner subscribes once to
 * this workspace's private topic and gets a phone notification instantly.
 */
export function notifyTopic(workspaceId: string): string {
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_URL ?? "zernflow";
  return "zf-" + createHash("sha256").update(workspaceId + ":" + secret).digest("hex").slice(0, 24);
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://zernflow-flame.vercel.app";

export async function sendNotification(
  workspaceId: string,
  message: string,
  opts?: { title?: string; conversationId?: string | null }
) {
  // JSON publishing keeps accents and emojis intact in the title.
  const res = await fetch("https://ntfy.sh/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      topic: notifyTopic(workspaceId),
      title: opts?.title ?? "ZernFlow",
      message: message.slice(0, 1000),
      priority: 4,
      tags: ["speech_balloon"],
      ...(opts?.conversationId ? { click: `${APP_URL}/dashboard/inbox?c=${opts.conversationId}` } : {}),
    }),
  });
  if (!res.ok) throw new Error(`ntfy ${res.status}`);
}
