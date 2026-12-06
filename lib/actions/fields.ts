"use server";

import { revalidatePath } from "next/cache";
import { getWorkspace } from "@/lib/workspace";

/** ManyChat "Renombrar": only the visible name changes; the slug stays so flows keep working. */
export async function renameField(fieldId: string, name: string) {
  const clean = name.trim();
  if (!clean) return { error: "Escribí un nombre" };
  const { workspace, supabase } = await getWorkspace();
  const { error } = await supabase
    .from("custom_field_definitions")
    .update({ name: clean })
    .eq("id", fieldId)
    .eq("workspace_id", workspace.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/settings/fields");
  return { ok: true };
}

/** ManyChat "Eliminar": the field and its value on every contact are deleted. */
export async function deleteField(fieldId: string) {
  const { workspace, supabase } = await getWorkspace();
  const { error } = await supabase
    .from("custom_field_definitions")
    .delete()
    .eq("id", fieldId)
    .eq("workspace_id", workspace.id);
  if (error) return { error: error.message };
  revalidatePath("/dashboard/settings/fields");
  return { ok: true };
}
