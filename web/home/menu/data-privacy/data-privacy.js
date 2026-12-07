/**
 * menu/data-privacy — what we hold, and what a reader can ask us to do with it.
 *
 * The section exists to answer the question the privacy policy is too long to
 * answer quickly: "what do you keep about me?" One screen, plain sentences.
 */

import { t } from "../language-selector/lang-switcher.js";

export const id = "data-privacy";

export function title() {
  return t("menuDataPrivacy");
}

export function mount(container) {
  container.textContent = "";

  const intro = document.createElement("p");
  intro.className = "menu-section-lede";
  intro.textContent = t("dataPrivacyLede");

  const list = document.createElement("ul");
  list.className = "menu-facts";

  [
    ["dataPrivacyQueries", "dataPrivacyQueriesBody"],
    ["dataPrivacyHistory", "dataPrivacyHistoryBody"],
    ["dataPrivacyKeys", "dataPrivacyKeysBody"],
  ].forEach(([heading, body]) => {
    const item = document.createElement("li");
    const strong = document.createElement("strong");
    strong.textContent = t(heading);
    const text = document.createElement("span");
    text.textContent = t(body);
    item.append(strong, text);
    list.appendChild(item);
  });

  container.append(intro, list);
  return container;
}
