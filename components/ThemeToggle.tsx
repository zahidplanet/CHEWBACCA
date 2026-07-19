"use client";

import { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

/**
 * FLUXE 003 mode toggle — Porcelain by day, Void after dusk (rule M4),
 * with a one-tap override persisted in a cookie. The boot script in
 * app/layout.tsx reads the same cookie before paint, so there's no flash.
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [theme, setTheme] = useState<"light" | "dark" | null>(null);

  useEffect(() => {
    const current = document.documentElement.dataset.theme;
    setTheme(current === "dark" ? "dark" : "light");
  }, []);

  function toggle() {
    const next = theme === "dark" ? "light" : "dark";
    const root = document.documentElement;
    root.classList.add("fx-theme-transition");
    root.dataset.theme = next;
    document.cookie = `fx-theme=${next}; path=/; max-age=31536000; SameSite=Lax`;
    setTheme(next);
    window.setTimeout(() => root.classList.remove("fx-theme-transition"), 650);
  }

  if (theme === null) {
    return <span className={`inline-block h-12 w-12 ${className}`} aria-hidden />;
  }

  return (
    <button
      onClick={toggle}
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={theme === "dark" ? "Porcelain" : "Void"}
      className={`inline-flex h-12 w-12 items-center justify-center rounded-control fx-clay text-fx-slate transition-transform duration-micro ease-micro active:scale-95 hover:text-fx-ink ${className}`}
    >
      {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
