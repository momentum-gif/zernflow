import { getWorkspace } from "@/lib/workspace";
import { FieldsView } from "./fields-view";

export default async function FieldsPage() {
  const { workspace, supabase } = await getWorkspace();

  const [{ data: defs }, { data: values }, { data: flows }] = await Promise.all([
    supabase
      .from("custom_field_definitions")
      .select("id, name, slug, type, created_at")
      .eq("workspace_id", workspace.id)
      .order("name"),
    supabase.from("contact_custom_fields").select("field_id, custom_field_definitions!inner(workspace_id)").eq("custom_field_definitions.workspace_id", workspace.id),
    supabase.from("flows").select("name, nodes, status").eq("workspace_id", workspace.id).neq("status", "archived"),
  ]);

  const counts = new Map<string, number>();
  for (const v of (values ?? []) as Array<{ field_id: string }>) counts.set(v.field_id, (counts.get(v.field_id) ?? 0) + 1);

  const flowTexts = ((flows ?? []) as Array<{ name: string; nodes: unknown }>).map((f) => ({
    name: f.name,
    text: JSON.stringify(f.nodes ?? []),
  }));

  const fields = ((defs ?? []) as Array<{ id: string; name: string; slug: string; type: string; created_at: string }>).map((d) => ({
    ...d,
    contacts: counts.get(d.id) ?? 0,
    usedIn: flowTexts
      .filter((f) => f.text.includes(`"${d.slug}"`) || f.text.includes(`{{${d.slug}}}`))
      .map((f) => f.name),
  }));

  return <FieldsView fields={fields} />;
}
