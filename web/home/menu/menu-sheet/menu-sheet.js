/**
 * menu/menu-sheet — the ☰ button and the panel behind it.
 *
 * The menu is a list of sections, not a list of links: each entry renders its
 * own screen inside the panel, so a reader never leaves the page they were on
 * to read the privacy policy. Every section is its own folder under `menu/`,
 * and this file is the only place that knows they exist.
 */

import { t, onLangChange } from "../language-selector/lang-switcher.js";
import * as dataPrivacy from "../data-privacy/data-privacy.js";
import * as privacyPolicy from "../privacy-policy/privacy-policy.js";
import * as security from "../security/security.js";
import * as terms from "../terms-of-use/terms-of-use.js";
import * as about from "../about/about.js";
import * as settings from "../settings/settings.js";
import * as notifications from "../notifications/notifications.js";

/** Order matters: what a reader looks for most often sits at the top. */
export const SECTIONS = [settings, notifications, dataPrivacy, privacyPolicy, security, terms, about];

const ICON = "\u2630";

export function mountMenuSheet(container, options = {}) {
  container.textContent = "";

  const button = document.createElement("button");
  button.type = "button";
  button.className = "icon-button menu-button";
  button.setAttribute("aria-label", t("menuOpen"));
  button.setAttribute("aria-expanded", "false");
  button.setAttribute("aria-controls", "menu-sheet");
  button.textContent = ICON;

  const sheet = document.createElement("div");
  sheet.className = "menu-sheet";
  sheet.id = "menu-sheet";
  sheet.hidden = true;

  const list = document.createElement("nav");
  list.className = "menu-list";
  list.setAttribute("aria-label", t("menuOpen"));

  const body = document.createElement("div");
  body.className = "menu-body";
  body.hidden = true;

  const back = document.createElement("button");
  back.type = "button";
  back.className = "menu-back";
  back.textContent = `‹ ${t("menuBack")}`;
  back.addEventListener("click", () => showList());

  const bodyInner = document.createElement("div");
  bodyInner.className = "menu-body-inner";
  body.append(back, bodyInner);

  function showList() {
    list.hidden = false;
    body.hidden = true;
    bodyInner.textContent = "";
  }

  function openSection(section) {
    list.hidden = true;
    body.hidden = false;
    bodyInner.textContent = "";

    const heading = document.createElement("h2");
    heading.className = "menu-section-title";
    heading.textContent = section.title();
    bodyInner.appendChild(heading);

    section.mount(bodyInner, options.sectionOptions || {});
    bodyInner.focus?.();
  }

  SECTIONS.forEach((section) => {
    const item = document.createElement("button");
    item.type = "button";
    item.className = "menu-item";
    item.dataset.section = section.id;
    item.textContent = section.title();
    item.addEventListener("click", () => openSection(section));
    list.appendChild(item);
  });

  function close() {
    sheet.hidden = true;
    scrim.hidden = true;
    button.setAttribute("aria-expanded", "false");
    showList();
  }

  function open() {
    sheet.hidden = false;
    scrim.hidden = false;
    button.setAttribute("aria-expanded", "true");
    showList();
  }

  button.addEventListener("click", () => {
    if (sheet.hidden) open();
    else close();
  });

  // A click outside, or Escape, closes it — the same two ways every popover on
  // the web closes. Without this the panel traps the page on a phone.
  document.addEventListener("click", (event) => {
    if (sheet.hidden) return;
    if (sheet.contains(event.target) || button.contains(event.target)) return;
    close();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !sheet.hidden) close();
  });

  // The section titles are translated, so they are rebuilt when the language
  // changes rather than left in the old one until a reload.
  onLangChange(() => {
    button.setAttribute("aria-label", t("menuOpen"));
    list.setAttribute("aria-label", t("menuOpen"));
    back.textContent = `‹ ${t("menuBack")}`;
    Array.from(list.children).forEach((item, index) => {
      item.textContent = SECTIONS[index].title();
    });
    if (!body.hidden) showList();
  });

  // The button stays in the app bar; the drawer hangs off the body.
  //
  // Not a preference: the app bar sets `backdrop-filter`, and a filter makes its
  // element the containing block for `position: fixed` descendants. A drawer
  // left inside the bar would be positioned against the bar instead of the
  // window, which is exactly the floating box this is replacing.
  // A tap on the half of the screen the drawer does not cover closes it. The
  // document click handler below does that too, but it lets the tap land on
  // whatever was underneath — a quick link, the search field. On a phone the
  // drawer covers half the width, so this catches the other half.
  const scrim = document.createElement("div");
  scrim.className = "menu-scrim";
  scrim.hidden = true;
  scrim.addEventListener("click", () => close());

  container.append(button);
  document.body.append(scrim, sheet);
  sheet.append(list, body);
  return { open, close };
}
