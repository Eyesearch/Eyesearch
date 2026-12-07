/**
 * menu/settings — the switches a reader actually changes, stored on this device.
 *
 * Every row is a real preference with a real default; nothing here is a
 * placeholder for a feature that does not exist yet. Values live in
 * localStorage under `eyesearch:settings`, so they survive a reload and never
 * leave the browser.
 */

import { t } from "../language-selector/lang-switcher.js";

export const id = "settings";
const STORAGE_KEY = "eyesearch:settings";

/** The defaults. A key that is not here is not a setting. */
export const DEFAULTS = Object.freeze({
  safeSearch: true,
  twentyPerPage: false,
  openInNewTab: true,
});

export function title() {
  return t("menuSettings");
}

function read() {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
    return { ...DEFAULTS, ...raw };
  } catch (error) {
    return { ...DEFAULTS };
  }
}

function write(values) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
  } catch (error) {
    /* private mode: the switch still moves for this session */
  }
}

export function currentSettings() {
  return read();
}

export function mount(container, options = {}) {
  container.textContent = "";
  const values = read();

  const lede = document.createElement("p");
  lede.className = "menu-section-lede";
  lede.textContent = t("settingsLede");
  container.appendChild(lede);

  const rows = [
    ["safeSearch", t("settingsSafeSearch"), t("settingsSafeSearchBody")],
    ["twentyPerPage", t("settingsPerPage"), t("settingsPerPageBody")],
    ["openInNewTab", t("settingsNewTab"), t("settingsNewTabBody")],
  ];

  rows.forEach(([key, label, body]) => {
    const row = document.createElement("div");
    row.className = "menu-row";

    const text = document.createElement("div");
    text.className = "menu-row-text";
    const strong = document.createElement("strong");
    strong.textContent = label;
    const span = document.createElement("span");
    span.textContent = body;
    text.append(strong, span);

    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "menu-switch";
    toggle.setAttribute("role", "switch");
    toggle.setAttribute("aria-checked", String(Boolean(values[key])));
    toggle.setAttribute("aria-label", label);
    toggle.addEventListener("click", () => {
      const next = toggle.getAttribute("aria-checked") !== "true";
      toggle.setAttribute("aria-checked", String(next));
      const updated = { ...read(), [key]: next };
      write(updated);
      options.onChange?.(updated);
    });

    row.append(text, toggle);
    container.appendChild(row);
  });

  return container;
}
