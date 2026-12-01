export const THEME_KEY = "pesu-theme";
export const DEFAULT_THEME = "mango";

export const THEMES = [
  { id: "mango", label: "Mango", swatch: "#e85d04", surface: "#fffaf6" },
  { id: "lagoon", label: "Lagoon", swatch: "#0e7490", surface: "#f3fafc" },
  { id: "indigo", label: "Indigo", swatch: "#4f46e5", surface: "#f7f7ff" },
  { id: "plum", label: "Plum", swatch: "#a21caf", surface: "#fdf7fe" },
];

export function applyThemeColor(id: string) {
  const theme = THEMES.find((t) => t.id === id) ?? THEMES[0];
  document
    .querySelectorAll('meta[name="theme-color"]')
    .forEach((m) => m.setAttribute("content", theme.surface));
}

const surfaces = Object.fromEntries(THEMES.map((t) => [t.id, t.surface]));

export const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});var s=${JSON.stringify(surfaces)};if(t&&Object.prototype.hasOwnProperty.call(s,t)){document.documentElement.dataset.theme=t;document.addEventListener("DOMContentLoaded",function(){document.querySelectorAll('meta[name="theme-color"]').forEach(function(m){m.setAttribute("content",s[t])})})}}catch(e){}})()`;
