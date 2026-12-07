/**
 * home/feed-cards — the gold rate, fetched rather than typed.
 *
 * The gateway reads the quote and the exchange rate and does the arithmetic;
 * this card asks `/v1/feed/gold` and renders the answer. It cannot do the fetch
 * itself: the quote's source refuses a cross-origin request from a page.
 *
 * If the call fails the card says so and offers a retry. A stale number shown
 * as current is worse than no number.
 */

import { fetchGold } from "../../config/api-config.js";
import { t, onLangChange } from "../menu/language-selector/lang-switcher.js";


/** "7 Dec 2026, 9:41 pm" from the quote's timestamp, or the raw value if it is not one. */
function formatAsOf(value, lang) {
  const stamp = value ? new Date(value) : null;
  if (!stamp || Number.isNaN(stamp.getTime())) return value || "";
  return new Intl.DateTimeFormat(lang === "kn" ? "kn-IN" : "en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(stamp);
}

/**
 * @param {HTMLElement} container
 * @param {{refreshMs?: number}} options
 */
export function mountGoldCard(container, options = {}) {
  if (!container) throw new Error("mountGoldCard: container is required");

  const card = document.createElement("article");
  card.className = "feed-card gold-card";
  const heading = document.createElement("h2");
  heading.className = "section-title";
  const body = document.createElement("div");
  card.append(heading, body);
  container.appendChild(card);

  let snapshot = null;

  const money = (value, lang) =>
    new Intl.NumberFormat(lang === "kn" ? "kn-IN" : "en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(value);

  const render = () => {
    const lang = document.documentElement.lang || "en";
    heading.textContent = t("gold");
    body.textContent = "";

    if (!snapshot) {
      const placeholder = document.createElement("p");
      placeholder.className = "feed-muted";
      placeholder.textContent = t("goldLoading");
      body.appendChild(placeholder);
      return;
    }

    if (snapshot.error) {
      const message = document.createElement("p");
      message.className = "feed-muted";
      message.textContent = t("goldUnavailable");
      const retry = document.createElement("button");
      retry.type = "button";
      retry.className = "feed-action";
      retry.textContent = t("retry");
      retry.addEventListener("click", () => load());
      body.append(message, retry);
      return;
    }

    const price = document.createElement("p");
    price.className = "gold-price";
    price.textContent = money(snapshot.per10g24, lang);

    const unit = document.createElement("p");
    unit.className = "feed-muted";
    unit.textContent = t("goldPer10g");

    const carat = document.createElement("p");
    carat.className = "gold-carat";
    carat.textContent = `${t("gold22k")} ${money(snapshot.per10g22, lang)}`;

    const when = document.createElement("p");
    when.className = "feed-muted gold-when";
    // The gateway sends the quote's own timestamp; a raw ISO string in a card
    // is a machine's idea of a date.
    when.textContent = `${t("goldAsOf")} ${formatAsOf(snapshot.asOf, lang)}`;

    body.append(price, unit, carat, when);
  };

  async function load() {
    snapshot = null;
    render();
    try {
      const rate = await fetchGold();
      snapshot = { per10g24: rate.per10g24, per10g22: rate.per10g22, asOf: rate.asOf };
    } catch (error) {
      snapshot = { error: error && error.message ? error.message : "failed" };
    }
    render();
  }

  render();
  load();
  onLangChange(render);

  if (Number.isFinite(options.refreshMs) && options.refreshMs > 0) {
    setInterval(load, options.refreshMs);
  }

  return { refresh: load, element: card };
}
