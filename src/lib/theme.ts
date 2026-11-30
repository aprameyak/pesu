export const THEME_KEY = "pesu-theme";
export const DEFAULT_THEME = "mango";

export const THEMES = [
  { id: "mango", label: "Mango", swatch: "#e85d04" },
  { id: "lagoon", label: "Lagoon", swatch: "#0e7490" },
  { id: "indigo", label: "Indigo", swatch: "#4f46e5" },
  { id: "plum", label: "Plum", swatch: "#a21caf" },
];

export const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_KEY)});if(t&&${JSON.stringify(THEMES.map((x) => x.id))}.indexOf(t)>-1)document.documentElement.dataset.theme=t}catch(e){}})()`;
