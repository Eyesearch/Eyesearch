/**
 * home/feed-cards — live headlines.
 *
 * The card asks the gateway for `/v1/feed/news`, which reads the news channels'
 * YouTube feeds on the server. The browser cannot read those feeds itself —
 * they carry no CORS header — and a headline list built from an index is a list
 * of yesterday's pages. Each item is the video's own picture, its title and the
 * channel that published it.
 */

import { fetchNews } from "../../config/api-config.js";
import { t, onLangChange } from "../menu/language-selector/lang-switcher.js";

const HEADLINE_QUERY = { en: "top news headlines India today", kn: "ಇಂದಿನ ಪ್ರಮುಖ ಸುದ್ದಿ ಭಾರತ" };

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (error) {
    return "";
  }
}

/**
 * @param {HTMLElement} container
 * @param {{onOpen?: (query: string) => void, limit?: number}} options
 */
export function mountNewsCard(container, options = {}) {
  if (!container) throw new Error("mountNewsCard: container is required");
  const limit = Number.isFinite(options.limit) ? options.limit : 4;

  const card = document.createElement("article");
  card.className = "feed-card news-card";
  const heading = document.createElement("h2");
  heading.className = "section-title";
  const list = document.createElement("ul");
  list.className = "news-list";
  const footer = document.createElement("button");
  footer.type = "button";
  footer.className = "feed-action";
  card.append(heading, list, footer);
  container.appendChild(card);

  let items = null;
  let failed = false;

  const render = () => {
    const lang = document.documentElement.lang || "en";
    heading.textContent = t("news");
    footer.textContent = t("seeMore");

    list.textContent = "";
    if (failed) {
      const item = document.createElement("li");
      item.className = "feed-muted";
      item.textContent = t("newsUnavailable");
      list.appendChild(item);
      return;
    }
    if (!items) {
      for (let index = 0; index < 3; index += 1) {
        const item = document.createElement("li");
        const bar = document.createElement("div");
        bar.className = "skeleton";
        bar.style.height = "12px";
        item.appendChild(bar);
        list.appendChild(item);
      }
      return;
    }
    items.forEach((result) => {
      const item = document.createElement("li");
      item.className = "news-item";

      const anchor = document.createElement("a");
      anchor.className = "news-link";
      anchor.href = result.url;
      anchor.target = "_blank";
      anchor.rel = "noopener noreferrer";

      // The video's own frame, from the feed. A story with no picture keeps its
      // title and loses only the image.
      const thumb = document.createElement("img");
      thumb.className = "news-thumb";
      thumb.alt = "";
      thumb.loading = "lazy";
      thumb.decoding = "async";
      thumb.referrerPolicy = "no-referrer";
      thumb.src = typeof result.thumbnail === "string" ? result.thumbnail : "";
      if (!thumb.src) thumb.remove();
      else thumb.addEventListener("error", () => thumb.remove());

      const text = document.createElement("span");
      text.className = "news-text";

      const title = document.createElement("span");
      title.className = "news-title";
      title.textContent = result.title;
      if (lang === "kn" && /[\u0C80-\u0CFF]/.test(result.title || "")) title.setAttribute("lang", "kn");

      const host = document.createElement("span");
      host.className = "news-host";
      host.textContent = result.channel || hostOf(result.url);

      text.append(title, host);
      anchor.append(thumb, text);
      item.appendChild(anchor);
      list.appendChild(item);
    });
  };

  async function load() {
    failed = false;
    items = null;
    render();
    const lang = document.documentElement.lang === "kn" ? "kn" : "en";
    try {
      items = await fetchNews({ lang, limit });
      if (!items.length) failed = true;
    } catch (error) {
      failed = true;
    }
    render();
  }

  footer.addEventListener("click", () => {
    const lang = document.documentElement.lang === "kn" ? "kn" : "en";
    if (typeof options.onOpen === "function") options.onOpen(HEADLINE_QUERY[lang]);
  });

  render();
  load();
  onLangChange(() => {
    render();
    load();
  });

  return { refresh: load, element: card };
}
