import { createClient } from "@/lib/supabase/server";

const ZERNIO = "https://zernio.com/api/v1";

/** The signed-in user's workspace Zernio key (uploads go to Zernio's media storage). */
export async function workspaceZernioKey(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: member } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();
  if (!member) return null;
  const { data: ws } = await supabase
    .from("workspaces")
    .select("late_api_key_encrypted")
    .eq("id", member.workspace_id)
    .single();
  return ws?.late_api_key_encrypted ?? null;
}

/** Zernio POST /v1/media/presign → { uploadUrl, publicUrl }. */
export async function presign(apiKey: string, filename: string, contentType: string, size?: number) {
  const res = await fetch(`${ZERNIO}/media/presign`, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ filename, contentType, ...(size ? { size } : {}) }),
  });
  const body = (await res.json().catch(() => ({}))) as { uploadUrl?: string; publicUrl?: string; error?: string; message?: string };
  if (!res.ok || !body.uploadUrl || !body.publicUrl) {
    throw new Error(body.error || body.message || `Zernio presign failed (${res.status})`);
  }
  return { uploadUrl: body.uploadUrl, publicUrl: body.publicUrl };
}

/** The signed-in user's workspace AI Gateway key (null if none saved). */
export async function workspaceAiKey(): Promise<{ ok: boolean; key: string | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, key: null };
  const { data: member } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();
  if (!member) return { ok: false, key: null };
  const { data: ws } = await supabase.from("workspaces").select("ai_api_key").eq("id", member.workspace_id).single();
  return { ok: true, key: ws?.ai_api_key ?? null };
}

/*
 * Flow media (audios, images, videos, PDFs) live in our own Supabase Storage.
 * Zernio's uploads expire after 7 days unless a *post* uses them, so audios put
 * in a message step stopped being sent a week later.
 */
const BUCKET = "flow-media";

/** The signed-in user's workspace id. */
export async function currentWorkspaceId(): Promise<string | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: member } = await supabase
    .from("workspace_members")
    .select("workspace_id")
    .eq("user_id", user.id)
    .limit(1)
    .single();
  return member?.workspace_id ?? null;
}

async function storage() {
  const { createServiceClient } = await import("@/lib/supabase/server");
  const service = await createServiceClient();
  const { error } = await service.storage.getBucket(BUCKET);
  if (error) await service.storage.createBucket(BUCKET, { public: true });
  return service.storage.from(BUCKET);
}

function objectPath(workspaceId: string, filename: string) {
  const safe = filename.normalize("NFD").replace(/[^\w.-]+/g, "_").slice(-80) || "archivo";
  return `${workspaceId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safe}`;
}

/** Direct-upload URL in permanent storage → { uploadUrl, publicUrl }. */
export async function storagePresign(workspaceId: string, filename: string) {
  const bucket = await storage();
  const path = objectPath(workspaceId, filename);
  const { data, error } = await bucket.createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? "No se pudo preparar la subida");
  return { uploadUrl: data.signedUrl, publicUrl: bucket.getPublicUrl(path).data.publicUrl };
}

/** Upload through our server (fallback) → publicUrl. */
export async function storageUpload(workspaceId: string, filename: string, contentType: string, body: ArrayBuffer) {
  const bucket = await storage();
  const path = objectPath(workspaceId, filename);
  const { error } = await bucket.upload(path, body, { contentType, upsert: false });
  if (error) throw new Error(error.message);
  return bucket.getPublicUrl(path).data.publicUrl;
}
