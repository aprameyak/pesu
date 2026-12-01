"use client";

import { useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { DEFAULT_THEME, THEMES, THEME_KEY, applyThemeColor } from "@/lib/theme";

function subscribe(onChange: () => void) {
  window.addEventListener("pesu-theme", onChange);
  return () => window.removeEventListener("pesu-theme", onChange);
}

function read() {
  return document.documentElement.dataset.theme || DEFAULT_THEME;
}

export function ThemePicker() {
  const theme = useSyncExternalStore(subscribe, read, () => DEFAULT_THEME);

  const choose = (id: string) => {
    document.documentElement.setAttribute("data-theme", id);
    applyThemeColor(id);
    try {
      localStorage.setItem(THEME_KEY, id);
    } catch {}
    window.dispatchEvent(new Event("pesu-theme"));
  };

  return (
    <div className="mt-3 grid grid-cols-4 gap-2">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => choose(t.id)}
          aria-pressed={theme === t.id}
          className={cn(
            "flex flex-col items-center gap-1.5 rounded-2xl border-2 px-2 py-3 text-xs font-medium transition",
            theme === t.id ? "border-mango bg-mango/10" : "border-border bg-white/70"
          )}
        >
          <span className="h-6 w-6 rounded-full" style={{ background: t.swatch }} />
          {t.label}
        </button>
      ))}
    </div>
  );
}
