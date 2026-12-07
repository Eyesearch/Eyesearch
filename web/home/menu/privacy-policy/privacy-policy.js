/**
 * menu/privacy-policy — the full text, in the order a policy is read.
 *
 * Kept as data rather than markup so the wording can be reviewed as words, and
 * so a translation is a second array rather than a second file.
 */

import { t } from "../language-selector/lang-switcher.js";

export const id = "privacy-policy";

export function title() {
  return t("menuPrivacyPolicy");
}

const SECTIONS = [
  ["privacyCollectHeading", "privacyCollectBody"],
  ["privacyUseHeading", "privacyUseBody"],
  ["privacyNeverHeading", "privacyNeverBody"],
  ["privacyRightsHeading", "privacyRightsBody"],
];

export function mount(container) {
  container.textContent = "";

  const updated = document.createElement("p");
  updated.className = "menu-section-meta";
  updated.textContent = t("privacyUpdated");

  container.appendChild(updated);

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
