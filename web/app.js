/**
 * Composition root. Owns application state and wires the modules together; each
 * module is independent and talks back only through the callbacks declared here.
 *
 *   home/search-input      → onSearch(query)   (Enter or the search button only)
 *   home/media-tools       → onTranscript(text) / onImage(file), inside the bar
 *   home/quick-links       → navigation only
 *   home/feed-cards        → weather (Open-Meteo) + headlines (our own gateway)
 *   home/menu/menu-sheet        → ☰ and the seven sections behind it
 *   home/menu/theme-selector    → one toggle button, system default
 *   home/profile/*              → account placeholder, popover summary, history screen
 *   results/*              → tabs, cards, and the AI Mode chat panel
 *
 * Three views: home hero, results (own search bar + tabs + cards), history.
 */

import { searchWeb, retrieveContext, errorTextFor, ApiError } from "./config/api-config.js";
import { mountSearchInput } from "./home/search-input/search-input.js";
import { mountMicButton } from "./home/media-tools/mic-handler.js";
import { mountLensButton } from "./home/media-tools/lens-handler.js";
import { mountQuickLinks } from "./home/quick-links/quick-links.js";
import { mountWeatherCard } from "./home/feed-cards/weather-card.js";
import { mountNewsCard } from "./home/feed-cards/news-card.js";
import { mountGoldCard } from "./home/feed-cards/gold-card.js";
import { mountThemeToggle } from "./home/menu/theme-selector/theme-toggle.js";
import { mountMenuSheet } from "./home/menu/menu-sheet/menu-sheet.js";
import { t, getLang } from "./home/menu/language-selector/lang-switcher.js";
import { mountAuthPlaceholder } from "./home/profile/account/auth-placeholder.js";
import { addHistory } from "./home/profile/local-history/history-manager.js";
import { mountClearHistory } from "./home/profile/local-history/clear-history.js";
import { mountHistoryView } from "./home/profile/local-history/history-view.js";
import { mountTabSwitcher } from "./results/nav-tabs/tab-switcher.js";
import {
  createKnowledgeHero,
  createWebCard,
  equaliseCardHeights,
  pickKnowledgeCard,
} from "./results/result-cards/web-card.js";
import { mountChatPanel } from "./results/ai-chat/chat-panel.js";
import { createPagination } from "./results/pagination/pagination.js";

const mount = (name) => document.querySelector(`[data-mount="${name}"]`);

const state = {
  query: "",
  tab: "all",
  controller: null,
  token: 0,
  lastPayload: null,
  view: "home",
  // Which page of results is on screen, and the pages already fetched. The
  // client used to ask for page 1 and only page 1, so every page below the
  // tenth result was crawled and never seen.
  page: 1,
  totalPages: 1,
  pages: new Map(),
};

const els = {
  home: document.getElementById("home-section"),
  results: document.getElementById("results-region"),
  history: document.getElementById("history-view"),
  cards: document.getElementById("result-cards"),
  notice: document.getElementById("app-notice"),
  profilePanel: document.getElementById("profile-panel"),
  profileToggle: document.querySelector('[data-action="toggle-profile"]'),
  backButton: document.querySelector('.app-bar button[data-action="go-home"]'),
  closeHistory: document.querySelector('[data-action="close-history"]'),
  brand: document.querySelector('a[data-action="go-home"]'),
};

/* ------------------------------ small helpers ----------------------------- */

function applyStaticText() {
  document.querySelectorAll("[data-i18n]").forEach((node) => {
    node.textContent = t(node.getAttribute("data-i18n"));
  });
  document.documentElement.lang = getLang();
}

function showNotice(message, { ok = false } = {}) {
  if (!els.notice) return;
  els.notice.textContent = message;
  els.notice.classList.toggle("notice-ok", ok);
  els.notice.hidden = !message;
}

/** @param {"home"|"results"|"history"} view */
function setView(view) {
  state.view = view;
  if (els.home) els.home.hidden = view !== "home";
  if (els.results) els.results.hidden = view !== "results";
  if (els.history) els.history.hidden = view !== "history";
  if (els.backButton) els.backButton.hidden = view !== "results";
}

function setBusy(busy) {
  if (els.cards) els.cards.setAttribute("aria-busy", busy ? "true" : "false");
}

function closeProfilePanel() {
  if (!els.profilePanel || els.profilePanel.hidden) return;
  els.profilePanel.hidden = true;
  els.profileToggle?.setAttribute("aria-expanded", "false");
}

function renderSkeletons(count = 4) {
  if (!els.cards) return;
  els.cards.textContent = "";
  for (let index = 0; index < count; index += 1) {
    const row = document.createElement("div");
    row.className = "card card-skeleton";
    row.setAttribute("aria-hidden", "true");
    const lineA = document.createElement("div");
    lineA.className = "skeleton";
    lineA.style.height = "14px";
    lineA.style.width = "62%";
    const lineB = document.createElement("div");
    lineB.className = "skeleton";
    lineB.style.height = "11px";
    lineB.style.marginTop = "10px";
    const lineC = document.createElement("div");
    lineC.className = "skeleton";
    lineC.style.height = "11px";
    lineC.style.marginTop = "6px";
    lineC.style.width = "84%";
    row.append(lineA, lineB, lineC);
    els.cards.appendChild(row);
  }
}

function renderEmpty(title, text) {
  if (!els.cards) return;
  els.cards.textContent = "";
  const wrap = document.createElement("div");
  wrap.className = "empty-state";
  const heading = document.createElement("h3");
  heading.textContent = title;
  const body = document.createElement("p");
  body.textContent = text;
  wrap.append(heading, body);
  els.cards.appendChild(wrap);
}

/**
 * The answer when the index holds nothing but knows who publishes it.
 *
 * "No results" and "we cannot read this site" are different statements, and the
 * reader can act on the second one. The gateway says which site it is; this
 * shows it as a link instead of leaving the page empty.
 */
function renderOfficial(official) {
  if (!els.cards || !official || !official.domain) return false;
  els.cards.textContent = "";
  const wrap = document.createElement("div");
  wrap.className = "empty-state";

  const heading = document.createElement("h3");
  heading.textContent = t("officialTitle").replace("{{domain}}", official.domain);

  const body = document.createElement("p");
  body.textContent = t("officialBody");

  const link = document.createElement("a");
  link.className = "official-link";
  link.href = `https://${official.domain}/`;
  link.rel = "noopener noreferrer";
  link.target = "_blank";
  link.textContent = t("officialOpen").replace("{{domain}}", official.domain);

  wrap.append(heading, body, link);
  els.cards.appendChild(wrap);
  return true;
}

function renderError(error) {
  if (!els.cards) return;
  els.cards.textContent = "";
  const wrap = document.createElement("div");
  wrap.className = "error-state";
  const heading = document.createElement("h3");
  heading.textContent = error instanceof ApiError ? errorTextFor(error.code) : t("errorTitle");
  const body = document.createElement("p");
  body.textContent = error && error.message ? error.message : t("errorBody");
  const retry = document.createElement("button");
  retry.type = "button";
  retry.className = "retry-button";
  retry.textContent = t("retry");
  retry.addEventListener("click", () => runSearch(state.query));
  wrap.append(heading, body, retry);
  els.cards.appendChild(wrap);
  latency.reset();
}

function terms(query) {
  return query
    .split(/\s+/)
    .filter((word) => word.length > 1)
    .slice(0, 6);
}

function syncUrl(query, push, page = 1) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (query && page > 1) params.set("page", String(page));
  const search = params.toString();
  const target = query ? `?${search}` : location.pathname;
  try {
    if (push) history.pushState({ q: query }, "", target);
    else history.replaceState({ q: query }, "", target);
  } catch (error) {
    /* file:// or sandboxed contexts: URL sync is optional */
  }
}

/** Keep the home bar and the results bar showing the same query. */
function setInputs(value) {
  homeInput.setValue(value);
  resultsInput.setValue(value);
}

/* --------------------------------- results -------------------------------- */

/**
 * One page of results, from the cache when it is there.
 *
 * The cache is what makes a page number feel instant: page 2 is usually fetched
 * while page 1 is being read, so pressing it swaps the list rather than waiting
 * on the network.
 */
async function loadPage(query, page, signal) {
  const cached = state.pages.get(page);
  if (cached) return cached;
  const payload = await searchWeb(query, { page, signal });
  state.pages.set(page, payload);
  return payload;
}

/** How many pages are held in memory. Bounded so a long session cannot grow. */
const PAGE_CACHE_LIMIT = 5;

/**
 * Fetch the next page while the reader is still on this one.
 *
 * One page ahead, not all of them: ten cards at a time is a page, twenty in
 * memory is nothing, and two hundred would be a phone's worth of work for pages
 * nobody opens. Skipped entirely when the reader has asked to save data or is
 * on a slow connection.
 */
function prefetchPage(query, page, token) {
  if (page > state.totalPages) return;
  if (state.pages.has(page)) return;

  const connection = navigator.connection;
  if (connection && (connection.saveData || /(^|-)2g$/.test(connection.effectiveType || ""))) {
    return;
  }

  const run = async () => {
    try {
      const payload = await searchWeb(query, { page });
      // The reader may have moved on: a different query, or home.
      if (token !== state.token || state.query !== query) return;
      state.pages.set(page, payload);
      while (state.pages.size > PAGE_CACHE_LIMIT) {
        const oldest = state.pages.keys().next().value;
        if (oldest === state.page) break;
        state.pages.delete(oldest);
      }
      if (page === state.page) {
        state.lastPayload = payload;
        renderPayload(payload, query, state.tab);
      }
    } catch (error) {
      /* a prefetch that fails is not an error the reader needs to see */
    }
  };

  if (typeof requestIdleCallback === "function") requestIdleCallback(run, { timeout: 2000 });
  else setTimeout(run, 300);
}

/** Show a page that is already in hand, or fetch it and show it. */
async function goToPage(page) {
  const target = Math.max(1, Math.trunc(page) || 1);
  if (target === state.page || !state.query) return;

  state.token += 1;
  const token = state.token;
  if (state.controller) state.controller.abort();
  const controller = new AbortController();
  state.controller = controller;

  state.page = target;
  syncUrl(state.query, true, target);

  const ready = state.pages.get(target);
  if (ready) {
    state.lastPayload = ready;
    renderPayload(ready, state.query, state.tab);
    prefetchPage(state.query, target + 1, token);
    window.scrollTo({ top: 0, behavior: "smooth" });
    return;
  }

  renderSkeletons();
  setBusy(true);
  latency.setLoading();
  try {
    const payload = await loadPage(state.query, target, controller.signal);
    if (token !== state.token) return;
    state.lastPayload = payload;
    renderPayload(payload, state.query, state.tab);
    prefetchPage(state.query, target + 1, token);
    window.scrollTo({ top: 0, behavior: "smooth" });
  } catch (error) {
    if (token !== state.token) return;
    renderError(error);
  } finally {
    if (token === state.token) {
      setBusy(false);
      latency.reset();
    }
  }
}

async function runSearch(query, { tab = state.tab } = {}) {
  const cleaned = String(query || "").replace(/\s+/g, " ").trim();
  if (!cleaned) {
    goHome();
    return;
  }

  state.query = cleaned;
  state.tab = tab;
  state.token += 1;
  const token = state.token;

  if (state.controller) state.controller.abort();
  const controller = new AbortController();
  state.controller = controller;

  setInputs(cleaned);
  setView("results");
  closeProfilePanel();
  syncUrl(cleaned, true);
  showNotice("");
  renderSkeletons();
  setBusy(true);
  latency.setLoading();
  addHistory(cleaned);

  const started = performance.now();

  if (tab === "ai") {
    // AI Mode: a conversational answer, streamed, seeded with this query.
    setBusy(false);
    if (els.cards) els.cards.textContent = "";
    document.body.dataset.tab = "ai";
    chatPanel.ask(cleaned);
    return;
  }
  document.body.dataset.tab = "all";
  chatPanel.clear();

  // A new query starts a new result set: the pages cached for the last one are
  // no longer answers to anything.
  state.pages.clear();
  state.page = 1;
  state.totalPages = 1;

  try {
    const payload = await loadPage(cleaned, 1, controller.signal);
    if (token !== state.token) return;

    state.lastPayload = payload;
    renderPayload(payload, cleaned, tab, started);
    prefetchPage(cleaned, 2, token);
  } catch (error) {
    if (token !== state.token) return;
    if (error && (error.name === "AbortError" || error.name === "TimeoutError")) {
      // The skeleton cards are already on screen. Returning here used to leave
      // them there for ever, which is what "loading indefinitely" looked like.
      renderError(new ApiError("The search timed out.", { code: "timeout" }));
      return;
    }
    renderError(error);
  } finally {
    // Always, whichever way the request ended: the busy flag and the latency
    // readout must not outlive the attempt that set them.
    if (token === state.token) {
      setBusy(false);
      latency.reset();
    }
  }
}

function renderPayload(payload, query, tab) {
  const results = payload.results || [];
  if (results.length === 0) {
    // A named scheme the index knows but cannot read is answered with the site
    // that publishes it, not with an empty page.
    if (renderOfficial(payload.official)) return;
    renderEmpty(t("noResultsFor").replace("{{query}}", query), t("noResultsBody"));
    return;
  }

  els.cards.textContent = "";
  const fragment = document.createDocumentFragment();

  // One knowledge card, above the list. It is not part of `results`: those are
  // pages we crawled, and an external answer mixed into that list would look
  // like one of them.
  //
  // One, not a row: the secondary cards used to sit under it as a carousel, and
  // they competed with the results for attention while saying less than any of
  // them. The card that answers the query is the card worth showing.
  const knowledgeCard = pickKnowledgeCard(payload.primary_card, payload.knowledge_cards, query);
  const hero = createKnowledgeHero(knowledgeCard, {
    moreLabel: t("more"),
    lessLabel: t("showLess"),
  });
  if (hero) fragment.appendChild(hero);

  results.forEach((result) => {
    fragment.appendChild(createWebCard(result, { terms: terms(query), compact: tab === "ai" }));
  });
  els.cards.appendChild(fragment);

  // Give every card the height of the tallest one in this set. Content differs
  // — a brand line here, a two-line snippet there — and letting each card size
  // itself makes the column stair-step, which reads as broken rather than tidy.
  equaliseCardHeights(els.cards);

  renderPagination(payload);

  if (payload.degraded) showNotice(t("degradedNotice"));

  // Re-equalise when the window changes size: the cards are laid out again, and
  // a floor measured at the old width is wrong at the new one. Crossing the
  // mobile breakpoint removes it entirely.
  window.addEventListener("resize", () => {
    if (state.resizeTimer) clearTimeout(state.resizeTimer);
    state.resizeTimer = setTimeout(() => equaliseCardHeights(els.cards), 120);
  });
}

/**
 * Page numbers under the list.
 *
 * How many pages there are comes from the total the API reports against the
 * page size; the API caps how deep it will go, so a wildcard query cannot ask
 * for page nine thousand. The element is rebuilt on every render and removed
 * when there is only one page, so a short result set has no footer at all.
 */
function renderPagination(payload) {
  const existing = document.getElementById("results-pagination");
  if (existing) existing.remove();

  // How many pages there are. `total_estimate` is the size of this page, not
  // the number of matches — counting every match on a broad query is not
  // something the gateway can afford — so the honest signal is `has_more`: the
  // pool came back full, so there is another page behind this one. The window
  // grows as the reader advances, and stops at the gateway's own limit of 20.
  const shown = (payload.results || []).length;
  const perPage = shown || 10;
  const total = Number(payload.total_estimate) || 0;
  const reported = Math.ceil(total / perPage);
  // `has_more` is the gateway's own answer and is used when it is there. A
  // gateway that predates it sends nothing, and a page that came back full is
  // the same evidence by another route — so the footer appears either way
  // rather than depending on a deploy having landed.
  const full = shown >= (Number(payload.limit) || 10);
  const hasMore = payload.has_more === true || (payload.has_more === undefined && full);
  const reachable = hasMore ? Math.max(reported, state.page + 2) : state.page;
  const totalPages = Math.max(1, Math.min(20, reachable));
  state.totalPages = totalPages;

  if (totalPages <= 1) return;

  const nav = createPagination({
    page: state.page,
    totalPages,
    onPage: goToPage,
    label: t("resultPages") || "Result pages",
  });
  if (!nav) return;
  nav.id = "results-pagination";
  els.cards.after(nav);
}

/** Reset to the home hero: clear results, the URL and the in-flight request. */
function goHome({ focus = true } = {}) {
  state.token += 1;
  if (state.controller) {
    state.controller.abort();
    state.controller = null;
  }
  state.query = "";
  state.lastPayload = null;
  state.page = 1;
  state.totalPages = 1;
  state.pages.clear();
  const pagination = document.getElementById("results-pagination");
  if (pagination) pagination.remove();
  if (els.cards) els.cards.textContent = "";
  latency.reset();
  showNotice("");
  setView("home");
  syncUrl("", false);
  closeProfilePanel();
  if (focus) homeInput.focus();
}

/* --------------------------------- history -------------------------------- */

function openHistory() {
  closeProfilePanel();
  setView("history");
  historyView.refresh();
}

function closeHistory() {
  setView(state.query ? "results" : "home");
}

/* --------------------------------- mounting -------------------------------- */

const homeInput = mountSearchInput(mount("search-input"), {
  id: "search-input",
  onSearch: (query) => runSearch(query),
  onClear: () => goHome({ focus: false }),
});

const resultsInput = mountSearchInput(mount("results-search"), {
  id: "results-search-input",
  compact: true,
  onSearch: (query) => runSearch(query),
  onClear: () => {
    resultsInput.clear();
    homeInput.clear();
    goHome({ focus: false });
  },
});

// Voice and camera sit inside both bars.
mountMicButton(homeInput.actions, {
  onTranscript: (text) => runSearch(text),
  onError: (message) => showNotice(message),
});
mountLensButton(homeInput.actions, {
  onImage: (file) => showNotice(t("lensNotice").replace("{name}", file && file.name ? file.name : "image")),
  onError: (message) => showNotice(message),
});
mountMicButton(resultsInput.actions, {
  onTranscript: (text) => runSearch(text),
  onError: (message) => showNotice(message),
});
mountLensButton(resultsInput.actions, {
  onImage: (file) => showNotice(t("lensNotice").replace("{name}", file && file.name ? file.name : "image")),
  onError: (message) => showNotice(message),
});

// The timing line and source-attribution badges were removed from the UI; the
// no-op shim keeps the surrounding flow untouched.
const latency = { update() {}, reset() {}, setLoading() {} };

const tabs = mountTabSwitcher(mount("nav-tabs"), {
  onChange: (tab) => {
    if (state.query) runSearch(state.query, { tab });
    else state.tab = tab;
  },
});

const chatPanel = mountChatPanel(mount("ai-chat"), {});

const historyView = mountHistoryView(mount("history-full"), {
  onPick: (query) => {
    runSearch(query);
  },
});

mountQuickLinks(mount("quick-links"), {});

// Two small cards side by side — weather, gold — and the news under them,
// full width. On a phone that order is the same, stacked.
const feed = document.createElement("div");
feed.className = "feed-grid";

const pair = document.createElement("div");
pair.className = "feed-pair";
const weatherMount = document.createElement("div");
const goldMount = document.createElement("div");
pair.append(weatherMount, goldMount);

const newsMount = document.createElement("div");
newsMount.className = "feed-news";

feed.append(pair, newsMount);
mount("feed-cards").appendChild(feed);

mountWeatherCard(weatherMount, {});
mountGoldCard(goldMount, { refreshMs: 30 * 60 * 1000 });
mountNewsCard(newsMount, { onOpen: (query) => runSearch(query) });

// The menu is a sheet of sections, not a row of icons. The theme toggle keeps
// its own place beside the profile button.
mountMenuSheet(mount("menu"), {});
mountThemeToggle(mount("theme"));

mountAuthPlaceholder(mount("account"));
mountClearHistory(mount("history"), {
  onOpenHistory: () => openHistory(),
  onPick: (query) => runSearch(query),
  onCleared: () => closeProfilePanel(),
});

/* ------------------------------ navigation --------------------------------- */

els.backButton?.addEventListener("click", () => goHome());
els.closeHistory?.addEventListener("click", () => closeHistory());
els.brand?.addEventListener("click", (event) => {
  event.preventDefault();
  goHome();
});

els.profileToggle?.addEventListener("click", () => {
  const open = els.profilePanel.hidden;
  els.profilePanel.hidden = !open;
  els.profileToggle.setAttribute("aria-expanded", String(open));
});

document.addEventListener("click", (event) => {
  if (!els.profilePanel || els.profilePanel.hidden) return;
  const inside = els.profilePanel.contains(event.target) || els.profileToggle?.contains(event.target);
  if (!inside) closeProfilePanel();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && state.view === "history") closeHistory();
});

window.addEventListener("popstate", (event) => {
  const query = (event.state && event.state.q) || new URLSearchParams(location.search).get("q") || "";
  if (query) runSearch(query);
  else goHome({ focus: false });
});

/* ----------------------------- service worker ------------------------------ */

if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
  window.addEventListener("load", () => {
    // The query string is the point: a different URL is a different worker, so the
    // browser fetches this one instead of keeping the cached script that pinned
    // the old gateway. Bump it with CACHE_NAME in sw.js.
    navigator.serviceWorker.register("./sw.js?v=25").catch((error) => {
      console.warn("eyesearch: service worker registration failed", error);
    });
  });
}

/* ----------------------------------- boot ---------------------------------- */

applyStaticText();
setView("home");

const initialQuery = new URLSearchParams(location.search).get("q");
if (initialQuery && initialQuery.trim()) {
  runSearch(initialQuery);
}

// Exposed for tests and for embedding the page elsewhere.
window.EyeSearchApp = {
  search: (query, options) => runSearch(query, options),
  home: () => goHome(),
  openHistory: () => openHistory(),
  closeHistory: () => closeHistory(),
  getState: () => ({ ...state, controller: undefined }),
};
