/**
 * menu/notifications — what we would tell a reader about, and how often.
 *
 * Off by default, and every switch says exactly what would arrive. A settings
 * screen that offers "notifications" without saying which ones is asking for
 * consent to something unspecified.
 */

import { t } from "../language-selector/lang-switcher.js";

export const id = "notifications";
const STORAGE_KEY = "eyesearch:notifications";

export const DEFAULTS = Object.freeze({
  newPages: false,
  indexNotices: true,
  productUpdates: false,
});

export function title() {
  return t("menuNotifications");
}

function read() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}") };
  } catch (error) {
    return { ...DEFAULTS };
  }
}

function write(values) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
  } catch (error) {
    /* private mode */
  }
}

export function currentNotifications() {
  return read();
}

export function mount(container, options = {}) {
  container.textContent = "";
  const values = read();

  const lede = document.createElement("p");
  lede.className = "menu-section-lede";
  lede.textContent = t("notificationsLede");
  container.appendChild(lede);

  const rows = [
    ["newPages", t("notificationsNewPages"), t("notificationsNewPagesBody")],
    ["indexNotices", t("notificationsIndex"), t("notificationsIndexBody")],
    ["productUpdates", t("notificationsProduct"), t("notificationsProductBody")],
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
