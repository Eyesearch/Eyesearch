/**
 * menu/terms-of-use — short, because the product is short: we return pages, and
 * the reader checks them. Each clause says what we promise and what we do not.
 */

import { t } from "../language-selector/lang-switcher.js";

export const id = "terms-of-use";

export function title() {
  return t("menuTerms");
}

const SECTIONS = [
  ["termsGetHeading", "termsGetBody"],
  ["termsNotPromiseHeading", "termsNotPromiseBody"],
  ["termsLimitsHeading", "termsLimitsBody"],
  ["termsAttributionHeading", "termsAttributionBody"],
];

export function mount(container) {
  container.textContent = "";
  SECTIONS.forEach(([heading, body]) => {
    const h = document.createElement("h3");
    h.className = "menu-section-heading";
    h.textContent = t(heading);

    const p = document.createElement("p");
    p.className = "menu-section-body";
    p.textContent = t(body);

    container.append(h, p);
  });
  return container;
}
