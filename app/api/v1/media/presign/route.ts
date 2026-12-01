import { NextRequest, NextResponse } from "next/server";
import { currentWorkspaceId, storagePresign } from "@/lib/media-upload";

/** POST { filename, contentType } → { uploadUrl, publicUrl } for a direct upload to permanent storage. */
export async function POST(request: NextRequest) {
  const ws = await currentWorkspaceId();
  if (!ws) return NextResponse.json({ error: "No autorizado" }, { status: 401 });
  const { filename, contentType } = (await request.json().catch(() => ({}))) as {
    filename?: string;
    contentType?: string;
  };
  if (!filename || !contentType) return NextResponse.json({ error: "Falta el archivo" }, { status: 400 });
  try {
    return NextResponse.json(await storagePresign(ws, filename));
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "No se pudo subir" }, { status: 502 });
  }
}
