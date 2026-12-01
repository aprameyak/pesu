"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Map, BookOpen, BarChart3, RotateCcw, Dumbbell } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Home", icon: Home },
  { href: "/learn", label: "Path", icon: Map },
  { href: "/review", label: "Review", icon: RotateCcw },
  { href: "/practice", label: "Practice", icon: Dumbbell },
  { href: "/vocabulary", label: "Words", icon: BookOpen },
  { href: "/progress", label: "Progress", icon: BarChart3 },
];

export function AppNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-border/80 bg-white/90 backdrop-blur-md"
    >
      <div className="mx-auto flex max-w-lg items-stretch justify-around px-2 pb-[env(safe-area-inset-bottom)] pt-2">
        {NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-w-[3.5rem] flex-col items-center gap-0.5 rounded-xl px-2 py-2 text-[11px] font-semibold hover:text-mango",
                active ? "text-mango" : "text-ink-muted"
              )}
            >
              <Icon className="h-5 w-5" aria-hidden />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
