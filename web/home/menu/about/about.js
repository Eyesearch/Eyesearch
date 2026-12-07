/**
 * menu/about — what this is, who runs it, and the numbers it is built on.
 *
 * The counts are read from the same place the rest of the UI reads them, so a
 * page that says "183,308 pages" is not a number someone typed once in 2024.
 */

import { t } from "../language-selector/lang-switcher.js";

export const id = "about";

export function title() {
  return t("menuAbout");
}

export function mount(container, options = {}) {
  container.textContent = "";

  const lede = document.createElement("p");
  lede.className = "menu-section-lede";
  lede.textContent = t("aboutLede");

  const list = document.createElement("dl");
  list.className = "menu-stats";

  const stats = [
    [t("aboutPages"), options.pages || "—"],
    [t("aboutSites"), options.sites || "—"],
    [t("aboutCrawled"), t("aboutCrawledValue")],
    [t("aboutBuiltBy"), "Indo Workspace"],
  ];

  stats.forEach(([label, value]) => {
    const dt = document.createElement("dt");
    dt.textContent = label;
    const dd = document.createElement("dd");
    dd.textContent = String(value);
    list.append(dt, dd);
  });

  container.append(lede, list);
  return container;
}
