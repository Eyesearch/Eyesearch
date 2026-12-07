/**
 * menu/security — how the index and the API are protected, and where to report
 * a problem. Written for the reader who wants the mechanism, not a promise.
 */

import { t } from "../language-selector/lang-switcher.js";

export const id = "security";

export function title() {
  return t("menuSecurity");
}

const SECTIONS = [
  ["securityTransportHeading", "securityTransportBody"],
  ["securityKeysHeading", "securityKeysBody"],
  ["securityIsolationHeading", "securityIsolationBody"],
  ["securityReportHeading", "securityReportBody"],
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
