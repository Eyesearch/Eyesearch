/**
 * home/feed-cards — the gold rate, fetched rather than typed.
 *
 * Two free sources with no key and CORS open, which is why they are the ones
 * used: `api.gold-api.com` quotes gold in US dollars an ounce, and
 * `api.frankfurter.app` (ECB reference rates) gives dollars to rupees. The card
 * does the arithmetic — ₹ per 10 grams, 22 and 24 carat — and states the day it
 * is for, because a gold rate without a time is not a rate.
 *
 * Neither source is quoted on the page as an authority. If either call fails
 * the card says so and offers a retry; a stale number shown as current is worse
 * than no number.
 */

import { t, onLangChange } from "../menu/language-selector/lang-switcher.js";

const OUNCE_GRAMS = 31.1034768;
const TEN_GRAMS = 10;
const PURITY_24 = 0.999;
const PURITY_22 = 0.916;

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
    when.textContent = `${t("goldAsOf")} ${snapshot.asOf}`;

    body.append(price, unit, carat, when);
  };

  async function load() {
    snapshot = null;
    render();
    try {
      const [goldResponse, fxResponse] = await Promise.all([
        fetch("https://api.gold-api.com/price/XAU", { headers: { Accept: "application/json" } }),
        fetch("https://api.frankfurter.app/latest?from=USD&to=INR", {
          headers: { Accept: "application/json" },
        }),
      ]);
      if (!goldResponse.ok) throw new Error(`gold HTTP ${goldResponse.status}`);
      if (!fxResponse.ok) throw new Error(`fx HTTP ${fxResponse.status}`);

      const gold = await goldResponse.json();
      const fx = await fxResponse.json();

      const usdPerOunce = Number(gold && gold.price);
      const usdToInr = Number(fx && fx.rates && fx.rates.INR);
      if (!Number.isFinite(usdPerOunce) || !Number.isFinite(usdToInr)) {
        throw new Error("malformed payload");
      }

      const inrPerGram24 = (usdPerOunce * usdToInr) / OUNCE_GRAMS;
      // The quote's own time, not the browser's clock: a rate dated by the
      // reader's clock looks fresher than the number behind it.
      const quotedAt = gold.updatedAt ? new Date(gold.updatedAt) : null;
      snapshot = {
        per10g24: Math.round(inrPerGram24 * TEN_GRAMS * PURITY_24),
        per10g22: Math.round(inrPerGram24 * TEN_GRAMS * PURITY_22),
        asOf: new Intl.DateTimeFormat("en-IN", {
          dateStyle: "medium",
          timeStyle: "short",
        }).format(quotedAt && !Number.isNaN(quotedAt.getTime()) ? quotedAt : new Date()),
      };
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
