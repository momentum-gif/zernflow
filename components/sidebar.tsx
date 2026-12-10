"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  GitBranch,
  MessageSquare,
  Users,
  Radio,
  ListOrdered,
  BarChart3,
  Sprout,
  Plug,
  Settings,
  LogOut,
  Moon,
  Sun,
  ArrowLeftToLine,
  ArrowRightToLine,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { WorkspaceSwitcher } from "@/components/workspace-switcher";
import type { Database } from "@/lib/types/database";

type Workspace = Database["public"]["Tables"]["workspaces"]["Row"];

interface WorkspaceItem {
  id: string;
  name: string;
  slug: string;
  role: string;
}

function subscribeToThemeClass(callback: () => void) {
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => observer.disconnect();
}

const navigation = [
  { name: "Flows", href: "/dashboard/flows", icon: GitBranch },
  { name: "Inbox", href: "/dashboard/inbox", icon: MessageSquare },
  { name: "Contacts", href: "/dashboard/contacts", icon: Users },
  { name: "Broadcasts", href: "/dashboard/broadcasts", icon: Radio },
  { name: "Sequences", href: "/dashboard/sequences", icon: ListOrdered },
  { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
  { name: "Growth", href: "/dashboard/growth", icon: Sprout },
  { name: "Channels", href: "/dashboard/channels", icon: Plug },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

export function Sidebar({
  workspace,
  workspaces,
}: {
  workspace: Workspace;
  user: { id: string; email?: string };
  workspaces: WorkspaceItem[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = createClient();
  const dark = useSyncExternalStore(
    subscribeToThemeClass,
    () => document.documentElement.classList.contains("dark"),
    () => false
  );

  // ManyChat: "|←" folds the menu to icons only, "→|" opens it again. Remembered per browser.
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  useEffect(() => {
    setCollapsed(localStorage.getItem("sidebar-collapsed") === "1");
  }, []);
  function toggleCollapsed() {
    const next = !collapsed;
    setCollapsed(next);
    localStorage.setItem("sidebar-collapsed", next ? "1" : "0");
  }

  function toggleTheme() {
    const next = !dark;
    document.documentElement.classList.toggle("dark", next);
    localStorage.setItem("theme", next ? "dark" : "light");
  }

  async function handleSignOut() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const panel = (collapsed: boolean, mobile: boolean) => {
  const itemClass = (active: boolean) =>
    cn(
      "flex items-center gap-3 rounded-lg py-2 text-sm font-medium transition-colors",
      collapsed ? "justify-center px-0" : "px-3",
      active
        ? "bg-sidebar-accent text-sidebar-accent-foreground"
        : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
    );

  return (
    <div
      className={cn(
        "flex h-full shrink-0 flex-col border-r border-border bg-sidebar transition-[width] duration-200",
        mobile ? "w-72" : collapsed ? "w-14" : "w-60"
      )}
    >
      <div className={cn("border-b border-sidebar-border py-3", collapsed ? "px-2" : "px-3")}>
        {collapsed ? (
          <div
            title={workspace.name}
            className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-sidebar-accent text-xs font-semibold"
          >
            {(workspace.name || "?").slice(0, 1).toUpperCase()}
          </div>
        ) : (
          <WorkspaceSwitcher current={workspace} workspaces={workspaces} />
        )}
      </div>

      <nav className={cn("flex-1 space-y-1 overflow-y-auto", collapsed ? "p-2" : "p-3")}>
        {navigation.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => mobile && setMobileOpen(false)}
              title={collapsed ? item.name : undefined}
              className={itemClass(isActive)}
            >
              <item.icon className="h-4 w-4 shrink-0" />
              {!collapsed && item.name}
            </Link>
          );
        })}
      </nav>

      <div className={cn("space-y-1 border-t border-sidebar-border", collapsed ? "p-2" : "p-3")}>
        <button onClick={toggleTheme} title={collapsed ? (dark ? "Light mode" : "Dark mode") : undefined} className={cn("w-full", itemClass(false))}>
          {dark ? <Sun className="h-4 w-4 shrink-0" /> : <Moon className="h-4 w-4 shrink-0" />}
          {!collapsed && (dark ? "Light mode" : "Dark mode")}
        </button>
        <button onClick={handleSignOut} title={collapsed ? "Sign out" : undefined} className={cn("w-full", itemClass(false))}>
          <LogOut className="h-4 w-4 shrink-0" />
          {!collapsed && "Sign out"}
        </button>
        {!mobile && (
        <button
          onClick={toggleCollapsed}
          title={collapsed ? "Expandir menú" : "Contraer menú"}
          aria-label={collapsed ? "Expandir menú" : "Contraer menú"}
          className={cn("w-full", itemClass(false))}
        >
          {collapsed ? <ArrowRightToLine className="h-4 w-4 shrink-0" /> : <ArrowLeftToLine className="h-4 w-4 shrink-0" />}
          {!collapsed && "Contraer"}
        </button>
        )}
      </div>
    </div>
  );
  };

  const current = navigation.find((n) => pathname.startsWith(n.href));

  return (
    <>
      {/* Desktop */}
      <div className="hidden h-full md:flex">{panel(collapsed, false)}</div>

      {/* Phone: top bar + drawer */}
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-border bg-sidebar px-2 md:hidden">
        <button
          type="button"
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menú"
          className="rounded-md p-2 text-sidebar-foreground/80 hover:bg-sidebar-accent"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
        <span className="text-sm font-semibold">{current?.name ?? workspace.name}</span>
      </div>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          {panel(false, true)}
          <button type="button" aria-label="Cerrar menú" className="flex-1 bg-black/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}
    </>
  );
}
