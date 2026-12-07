/**
 * menu/theme-selector — one button, two states.
 *
 * Starts on the system theme (`prefers-color-scheme`), and a single click
 * flips to the opposite of what is currently rendered, persisting that explicit
 * choice in localStorage. The icon shows what a click will give you: a moon to
 * go dark, a sun to go light.
 */

const STORAGE_KEY = "eyesearch:theme";

// Drawn, not typed. An emoji is rendered by the operating system in its own
// font and its own colour, so it ignores the theme and sits at a different
// weight from every other icon in the bar.
const MOON_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" ' +
  'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
  '<path d="M20.5 14.6A8.6 8.6 0 0 1 9.4 3.5 8.6 8.6 0 1 0 20.5 14.6Z"/></svg>';

const SUN_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" ' +
  'stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' +
  '<circle cx="12" cy="12" r="4.1"/>' +
  '<path d="M12 2.6v2.2M12 19.2v2.2M2.6 12h2.2M19.2 12h2.2' +
  'M5.4 5.4l1.6 1.6M17 17l1.6 1.6M18.6 5.4 17 7M7 17l-1.6 1.6"/></svg>';

const media =
  typeof window !== "undefined" && window.matchMedia
    ? window.matchMedia("(prefers-color-scheme: dark)")
    : null;

function readStored() {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch (error) {
    return null;
  }
}

/** "system" until the user makes an explicit choice. */
let mode = readStored() || "system";
const listeners = new Set();

export function resolvedTheme() {
  if (mode === "system") return media && media.matches ? "dark" : "light";
  return mode;
}

export function getTheme() {
  return mode;
}

function apply() {
  const resolved = resolvedTheme();
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
  listeners.forEach((handler) => handler({ mode, resolved }));
  document.dispatchEvent(new CustomEvent("eyesearch:theme", { detail: { mode, resolved } }));
}

export function setTheme(next) {
  mode = next === "light" || next === "dark" ? next : "system";
  try {
    if (mode === "system") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, mode);
  } catch (error) {
    /* private mode: the choice simply does not persist */
  }
  apply();
  return mode;
}

export function toggleTheme() {
  return setTheme(resolvedTheme() === "dark" ? "light" : "dark");
}

export function onThemeChange(handler) {
  listeners.add(handler);
  return () => listeners.delete(handler);
}

if (media) {
  const onSystemChange = () => {
    if (mode === "system") apply();
  };
  if (typeof media.addEventListener === "function") media.addEventListener("change", onSystemChange);
  else if (typeof media.addListener === "function") media.addListener(onSystemChange);
}

/**
 * @param {HTMLElement} container
 */
export function mountThemeToggle(container) {
  if (!container) throw new Error("mountThemeToggle: container is required");

  const button = document.createElement("button");
  button.type = "button";
  button.className = "icon-button theme-toggle";
  button.dataset.action = "toggle-theme";

  const sync = () => {
    const resolved = resolvedTheme();
    const next = resolved === "dark" ? "light" : "dark";
    button.innerHTML = next === "dark" ? MOON_SVG : SUN_SVG;
    button.setAttribute("aria-label", next === "dark" ? "Switch to dark theme" : "Switch to light theme");
    button.setAttribute("title", next === "dark" ? "Dark theme" : "Light theme");
    button.setAttribute("aria-pressed", String(resolved === "dark"));
    button.dataset.resolved = resolved;
  };

  button.addEventListener("click", () => {
    toggleTheme();
    sync();
  });

  apply();
  sync();
  onThemeChange(sync);
  container.appendChild(button);

  return { element: button, getTheme, setTheme, toggle: toggleTheme };
}
