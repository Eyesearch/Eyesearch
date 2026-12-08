/**
 * results/result-cards — one structured result card.
 *
 * Everything here is built with DOM nodes and textContent: server strings are
 * never parsed as HTML, so a hostile result title cannot inject markup.
 *
 * Query terms are deliberately not highlighted: the card shows clean text, and
 * a "More" link appears only when the snippet is actually clamped.
 */

function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (error) {
    return "";
  }
}

/**
 * A card title should read like a page title, not a domain. When the backend
 * only had the hostname (a portal that refused the crawler), humanise the label
 * rather than echoing "karnataka.gov.in" back at the reader.
 */
function titleFor(result, host, fallbackUrl) {
  const raw = String(result.title || "").trim();
  const bare = host.replace(/^www\./, "");
  const looksLikeHost =
    !raw || raw.toLowerCase() === bare.toLowerCase() || raw.toLowerCase() === host.toLowerCase();
  if (!looksLikeHost) return raw;

  const label = (bare.split(".")[0] || "").replace(/[-_]+/g, " ").trim();
  if (!label) return raw || fallbackUrl || "Untitled result";
  if (label.length <= 4) return label.toUpperCase();
  return label.replace(/\b\w/g, (character) => character.toUpperCase());
}

const VERIFIED_SUFFIXES = [".gov.in", ".nic.in", ".ac.in"];

function isVerifiedDomain(host) {
  const value = String(host || "").toLowerCase();
  return VERIFIED_SUFFIXES.some((suffix) => value.endsWith(suffix));
}

const KIND_LABEL = { video: "Video", image: "Image", news: "News", film: "Film", document: "PDF" };

/**
 * The sixteen categories, as a reader would say them.
 *
 * A code with no label here still renders — as the code itself — which is what
 * keeps the UI working when the backend grows a category before this file does.
 */
const CATEGORY_LABELS = Object.freeze({
  GOV: "Government",
  FIN: "Finance",
  LEGAL: "Legal & Courts",
  TECH: "Tech & Dev",
  EDU: "Education",
  NEWS: "News & Media",
  JOBS: "Careers & Jobs",
  HEALTH: "Healthcare",
  TRANS: "Travel & Transit",
  UTIL: "Utilities",
  COMM: "Commerce",
  SOCIAL: "Community",
  CORP: "Business",
  FOOD: "Food & Dining",
  MEDIA: "Entertain",
  WEB: "Web",
});

/**
 * Every card carries a category chip, so a reader can tell a gazette notice from
 * a news item without opening either. `web` is the default rather than a gap:
 * a card with no chip looks like a bug next to one that has it.
 */
/**
 * "Crawled 2 days ago" from an ISO timestamp, or "" when there is no usable one.
 *
 * The card states the age rather than the date: a reader judging whether a page
 * is current thinks in "how long ago", and a timestamp in another timezone is
 * one more thing to convert. Anything older than a month is given in months,
 * because "37 days ago" is not easier to read than "a month ago".
 */
function crawledLabel(stamp) {
  if (!stamp || typeof stamp !== "string") return "";
  const then = new Date(stamp);
  if (Number.isNaN(then.getTime())) return "";

  const minutes = Math.floor((Date.now() - then.getTime()) / 60000);
  if (minutes < 1) return "Crawled just now";
  if (minutes < 60) return `Crawled ${minutes} min ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Crawled ${hours} ${hours === 1 ? "hour" : "hours"} ago`;

  const days = Math.floor(hours / 24);
  if (days === 1) return "Crawled yesterday";
  if (days < 31) return `Crawled ${days} days ago`;

  const months = Math.floor(days / 30);
  return `Crawled ${months} ${months === 1 ? "month" : "months"} ago`;
}

/**
 * The category code itself, for a class name. `categoryOf` gives the readable
 * word; this gives the thing the stylesheet keys on, and it falls back to WEB
 * for the same reason the word does — a card with no chip looks like a bug.
 */
function categoryCodeOf(result) {
  const fromServer = String(result.category || "").trim().toUpperCase();
  if (fromServer) return fromServer;
  const raw = String(KIND_LABEL[result.kind] || result.kind || "").trim().toUpperCase();
  return raw || "WEB";
}

function categoryOf(result) {
  // The server sends a short code from the sixteen the classifier assigns. The
  // badge shows the readable label; an unknown code is shown as itself rather
  // than hidden, so a new category appears in the UI the day the server starts
  // emitting it instead of waiting for a frontend release.
  const fromServer = String(result.category || "").trim();
  if (fromServer) {
    const code = fromServer.toUpperCase();
    return CATEGORY_LABELS[code] || code;
  }

  const raw = KIND_LABEL[result.kind] || result.kind || "";
  const cleaned = String(raw).replace(/[_-]+/g, " ").trim().toUpperCase();
  return cleaned || "WEB";
}

/**
 * @param {object} result one entry from /v1/search results[]
 * @param {{terms?: string[], compact?: boolean}} options
 * @returns {HTMLElement}
 */
/**
 * Make every card in the list the same height.
 *
 * Measured after layout, from the cards themselves, rather than guessed at in
 * CSS: the tallest card depends on the results on screen, and a fixed number in
 * the stylesheet would be wrong the first time a long title wrapped. The value
 * goes on the container so the cards read it through one variable.
 *
 * A card that has been expanded by its own "More" toggle grows past this, which
 * is the point — the minimum keeps the collapsed rows aligned.
 */
//: Below this width the cards size themselves instead of sharing a height.
const MOBILE_BREAKPOINT = 600;

export function equaliseCardHeights(container) {
  if (!container) return;
  const cards = [...container.querySelectorAll(".card")];
  if (cards.length < 2) return;

  // On a phone the column is the screen, so every card would inherit the height
  // of the tallest one — a single long result would make the whole list tall.
  // There, height follows the content.
  if (typeof window !== "undefined" && window.innerWidth <= MOBILE_BREAKPOINT) {
    container.style.removeProperty("--card-min-h");
    return;
  }

  // Clear the previous value first: measuring while the floor is still applied
  // would measure the floor, and the height could only ever grow.
  container.style.setProperty("--card-min-h", "0px");

  // Every card counts, federated ones included. A federated card is taller
  // because of its attribution line, and letting it stand taller than the rest
  // is exactly the ragged column this is here to prevent — so the row takes the
  // tallest card's height and the others follow it.
  const tallest = Math.max(
    ...cards.map((card) => Math.ceil(card.getBoundingClientRect().height)),
  );
  container.style.setProperty("--card-min-h", `${tallest}px`);
}

/**
 * The hero card: an external answer shown above the crawled results.
 *
 * Deliberately a different shape from a search result. It is one card, it is
 * larger, and it says where it came from — a federated answer is a claim from
 * somewhere else, and the reader is entitled to know that before they read it.
 * Presenting it as an ordinary result would make it look like a page we
 * crawled and verified.
 */
/**
 * The one knowledge card worth showing for this query.
 *
 * The backend ranks cards, and its ranking is about relevance, not identity: a
 * search for "karnataka" came back with "Architecture of Karnataka" as the hero
 * because that page mentions the word most densely. The reader asked what
 * Karnataka is, not what its architecture is.
 *
 * So an exact title match wins over the server's choice. Failing that the
 * server's choice stands, because it had the corpus and we do not.
 */
export function pickKnowledgeCard(primary, cards, query) {
  const wanted = String(query || "").trim().toLowerCase();
  const pool = [primary, ...(Array.isArray(cards) ? cards : [])].filter(
    (card) => card && typeof card === "object" && (card.title || card.snippet || card.snippet_short)
  );
  if (pool.length === 0) return null;
  if (!wanted) return primary || pool[0];

  const exact = pool.find(
    (card) => String(card.title || "").trim().toLowerCase() === wanted
  );
  if (exact) return exact;

  if (primary) return primary;

  return [...pool].sort(
    (a, b) => Number(b.relevance || 0) - Number(a.relevance || 0)
  )[0];
}

/** Below this the whole snippet fits and no toggle is shown. */
const SNIPPET_EXPAND_ABOVE = 220;

/** What the collapsed state shows. Cut at a word, never mid-word. */
const SNIPPET_EXCERPT = 200;

function excerptOf(text) {
  if (text.length <= SNIPPET_EXPAND_ABOVE) return text;
  const window = text.slice(0, SNIPPET_EXCERPT);
  const boundary = window.lastIndexOf(" ");
  const cut = boundary > 0 ? window.slice(0, boundary) : window;
  return `${cut.replace(/[\s,;:.\-—]+$/, "")}…`;
}

export function createKnowledgeHero(card, options = {}) {
  if (!card || (!card.title && !card.snippet_short && !card.snippet)) return null;

  const section = document.createElement("section");
  section.className = "knowledge-hero-card";
  section.setAttribute("aria-label", card.title || "Knowledge panel");

  const head = document.createElement("div");
  head.className = "knowledge-hero-head";

  const title = document.createElement("h2");
  title.className = "knowledge-hero-title";
  title.textContent = card.title || hostOf(card.url || "");
  head.appendChild(title);

  const badge = document.createElement("span");
  badge.className = "knowledge-hero-badge";
  badge.textContent = card.brand || card.brand_name || card.source || "external";
  head.appendChild(badge);
  section.appendChild(head);

  const body = document.createElement("p");
  body.className = "knowledge-hero-snippet";
  body.id = `knowledge-snippet-${Math.random().toString(36).slice(2, 9)}`;

  // The full text, not the preview. The preview is a display concern, and
  // letting the server decide where to stop is how a sentence ended at
  // "traced to its southern Neolithic and".
  const fullText = String(card.snippet_full || card.snippet_short || card.snippet || "").trim();
  const collapsed = excerptOf(fullText);
  body.textContent = collapsed;
  section.appendChild(body);

  if (collapsed !== fullText) {
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "knowledge-hero-more";
    toggle.textContent = options.moreLabel || "More";
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-controls", body.id);
    // Self-contained: the listener closes over this card's own nodes, so
    // re-rendering the panel replaces the button rather than stacking handlers.
    toggle.addEventListener("click", () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", expanded ? "false" : "true");
      body.textContent = expanded ? collapsed : fullText;
      toggle.textContent = expanded
        ? options.moreLabel || "More"
        : options.lessLabel || "Show less";
    });
    section.appendChild(toggle);
  }

  if (card.url) {
    const link = document.createElement("a");
    link.className = "knowledge-hero-link";
    link.href = card.url;
    link.rel = "noopener noreferrer";
    link.target = "_blank";
    link.textContent = hostOf(card.url) || card.url;
    section.appendChild(link);
  }

  return section;
}

export function createWebCard(result, options = {}) {
  const item = document.createElement("article");
  item.className = "card";
  if (options.compact) item.classList.add("card-compact");
  // Marked so the list can measure row height from ordinary cards: a federated
  // card carries an attribution line the others do not.
  if (result.federated === true) item.classList.add("card-federated");

  const url = typeof result.url === "string" ? result.url : "";
  const host = hostOf(url);
  const title = titleFor(result, host, url);

  const poster = result.thumbnail_url || result.poster_url;
  if (poster) {
    const media = document.createElement("div");
    media.className = "card-media";
    const image = document.createElement("img");
    image.src = poster;
    image.alt = "";
    image.loading = "lazy";
    image.addEventListener("error", () => media.remove());
    media.appendChild(image);
    item.appendChild(media);
  }

  const body = document.createElement("div");
  // Everything that belongs under the description, collected as it is built and
  // appended once at the end, so a card cannot end up with its action buttons
  // above its own title. Declared here because the attribution below uses it.
  const extras = document.createElement("div");
  extras.className = "card-extras";
  body.className = "card-body";

  const top = document.createElement("div");
  top.className = "card-top";

  const favicon = document.createElement("span");
  favicon.className = "card-favicon";
  if (host) {
    const icon = document.createElement("img");
    // The site's own icon, not a third party's copy of it. This used to fall
    // back to DuckDuckGo's icon service and then Google's, which meant every
    // card view told two other companies which page the reader was looking at —
    // and made the UI depend on two services that can rate-limit or disappear.
    // A site that serves no icon at /favicon.ico gets a letter tile instead,
    // which is honest and costs nothing.
    icon.src = `https://${host}/favicon.ico`;
    icon.alt = "";
    icon.width = 16;
    icon.height = 16;
    icon.loading = "lazy";
    icon.addEventListener("error", () => {
      const tile = document.createElement("span");
      tile.className = "card-favicon-tile";
      tile.textContent = host.charAt(0);
      icon.replaceWith(tile);
    });
    favicon.appendChild(icon);
  } else {
    const tile = document.createElement("span");
    tile.className = "card-favicon-tile";
    tile.textContent = "?";
    favicon.appendChild(tile);
  }

  // The server sends the path as words (agent 34), so the second line can say
  // "Health › Notifications" instead of a truncated URL. When it does not — an
  // older row, a federated card — the host alone is still the right answer:
  // it tells the reader whose page this is.
  const crumbs = Array.isArray(result.breadcrumbs)
    ? result.breadcrumbs.map((part) => String(part || "").trim()).filter(Boolean)
    : [];

  const crumb = document.createElement("span");
  crumb.className = "card-breadcrumb";
  if (crumbs.length) {
    crumb.appendChild(document.createTextNode(host ? `${host} › ` : ""));
    crumbs.forEach((part, index) => {
      if (index > 0) {
        const sep = document.createElement("span");
        sep.className = "card-crumb-sep";
        sep.setAttribute("aria-hidden", "true");
        // Spaces in the text, not only in the margin: this is read aloud and
        // extracted as text, and "Dept›Health" is not a breadcrumb there.
        sep.textContent = " › ";
        crumb.appendChild(sep);
      }
      const span = document.createElement("span");
      span.className = "card-crumb-part";
      span.textContent = part;
      crumb.appendChild(span);
    });
  } else {
    crumb.textContent = host || url;
  }

  if (isVerifiedDomain(host)) {
    const badge = document.createElement("span");
    badge.className = "card-verified";
    badge.title = "Official Indian public domain";
    badge.setAttribute("aria-label", "Verified official domain");
    badge.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">' +
      '<path d="M12 2.6l2.3 1.7 2.8-.2 1 2.6 2.4 1.5-.7 2.7.7 2.7-2.4 1.5-1 2.6-2.8-.2L12 21.4l-2.3-1.7-2.8.2-1-2.6L3.5 15.8l.7-2.7-.7-2.7 2.4-1.5 1-2.6 2.8.2z" ' +
      'fill="currentColor"/><path d="M8.6 12.2l2.2 2.2 4.6-4.6" fill="none" stroke="#fff" ' +
      'stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    crumb.appendChild(badge);
  }

  // Brand over breadcrumb, as Google stacks them: the site's name on one line
  // and where on the site this page sits on the next. A single row forced the
  // breadcrumb to compete with the brand for width.
  const headings = document.createElement("div");
  headings.className = "card-headings";

  const brandName = String(result.brand_name || "").trim();
  if (brandName) {
    const brand = document.createElement("span");
    brand.className = "card-brand";
    brand.textContent = brandName;
    headings.appendChild(brand);
  }
  headings.appendChild(crumb);
  top.append(favicon, headings);

  // Direct child of the header row, not of the breadcrumb: the crumb clips its
  // overflow, so a chip inside it can never reach the card's right edge.
  const category = document.createElement("span");
  // The code travels with the badge as a class as well as a word. Sixteen
  // categories in one colour is a chip that only tells you it is a chip; the
  // class is what lets each group be told apart at a glance.
  category.className = `card-category-badge card-category-${categoryCodeOf(result).toLowerCase()}`;
  category.textContent = categoryOf(result);
  top.appendChild(category);

  // Federated answers carry a `source`. Showing it is not decoration: the text
  // came from someone else, and the terms of the endpoints we use require the
  // attribution to be visible. A card that hides where its answer came from is
  // worse than no card.
  // Only a federated result carries text we did not index ourselves. The
  // `source` field is set on every row — it names the index, not a publisher —
  // so keying on it put "Source: eyesearch_index" on every card. Attribution is
  // for someone else's words, and there are none here.
  const sourceName = result.federated === true ? String(result.source || "").trim() : "";
  if (sourceName) {
    const attribution = document.createElement("div");
    attribution.className = "card-attribution";

    const label = document.createElement("span");
    label.className = "card-attribution-label";
    label.textContent = `Source: ${sourceName.charAt(0).toUpperCase()}${sourceName.slice(1)}`;

    const sourceUrl = String(result.source_url || result.url || "").trim();
    if (sourceUrl) {
      const outbound = document.createElement("a");
      outbound.className = "card-attribution-link";
      outbound.href = sourceUrl;
      outbound.target = "_blank";
      outbound.rel = "noopener noreferrer";
      outbound.textContent = "View original";
      attribution.append(label, outbound);
    } else {
      attribution.append(label);
    }
    extras.appendChild(attribution);
  }

  // The actions the page itself offers — Apply Online, Track Status, Login.
  // These are the reason someone searched for a government page: they came to
  // do the thing, not to read about it. The parser found them at crawl time and
  // the card has been ignoring them.
  const actions = Array.isArray(result.sitelinks) ? result.sitelinks : [];
  const usable = actions.filter(
    (link) =>
      link &&
      typeof link.url === "string" &&
      /^https?:\/\//i.test(link.url) &&
      typeof link.label === "string" &&
      link.label.trim(),
  );
  if (usable.length) {
    const row = document.createElement("div");
    row.className = "card-sitelinks";
    usable.slice(0, 4).forEach((link) => {
      const button = document.createElement("a");
      const intent = String(link.intent || "open").trim() || "open";
      button.className = `card-sitelink card-sitelink-${intent}`;
      button.href = link.url;
      button.target = "_blank";
      button.rel = "noopener noreferrer";
      button.textContent = link.label.trim();
      row.appendChild(button);
    });
    extras.appendChild(row);
  }

  // When we last crawled the page. An index cannot promise a page is current,
  // so it says how old it is and lets the reader judge — "2 days ago" is a fact,
  // "live" would be a claim we cannot support.
  const crawled = crawledLabel(result.indexed_at);
  if (crawled) {
    const age = document.createElement("div");
    age.className = "card-crawled";
    age.textContent = crawled;
    extras.appendChild(age);
  }

  // Structured facts a card can state outright — a phone number, a PIN code, a
  // date (agent 45). Only rendered when the server sent some.
  const entities = result.entities && typeof result.entities === "object" ? result.entities : null;
  if (entities) {
    const facts = [
      ...(Array.isArray(entities.phones) ? entities.phones : []),
      ...(Array.isArray(entities.pin_codes) ? entities.pin_codes.map((p) => `PIN ${p}`) : []),
      ...(Array.isArray(entities.dates) ? entities.dates : []),
    ].filter(Boolean);
    if (facts.length) {
      const box = document.createElement("ul");
      box.className = "card-facts";
      facts.slice(0, 4).forEach((fact) => {
        const item = document.createElement("li");
        item.textContent = String(fact);
        box.appendChild(item);
      });
      extras.appendChild(box);
    }
  }

  const heading = document.createElement("h3");
  heading.className = "card-title";
  const link = document.createElement("a");
  link.href = url || "#";
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  link.textContent = title;
  if (result.source) link.title = `Source: ${result.source}`;
  heading.appendChild(link);

  const snippet = document.createElement("p");
  snippet.className = "card-snippet";
  const snippetText = String(result.snippet || "").trim();
  snippet.textContent = snippetText;
  if (!snippetText) snippet.hidden = true;

  // A toggle, not a link away. The snippet is clamped to two lines; when that
  // clamp actually cuts text off, "More" expands it in place and becomes
  // "Less". Sending the reader to the site to read a sentence they were already
  // shown is worse than showing it here.
  const more = document.createElement("button");
  more.type = "button";
  more.className = "card-more";
  more.textContent = "More";
  more.hidden = true;
  more.setAttribute("aria-expanded", "false");
  more.addEventListener("click", () => {
    const expanded = snippet.classList.toggle("is-expanded");
    more.textContent = expanded ? "Less" : "More";
    more.setAttribute("aria-expanded", expanded ? "true" : "false");
  });

  // The toggle is positioned against the snippet rather than sitting after it,
  // so offering "More" does not make a card taller than its neighbours. The
  // wrapper is what gives it something to be positioned against.
  const snippetWrap = document.createElement("div");
  snippetWrap.className = "card-snippet-wrap";
  snippetWrap.append(snippet, more);

  // Order: who published it, what it is, what it says, then what you can do
  // about it and how old it is. The extras were being appended to `body` before
  // this line, which put the action buttons above the title.
  body.append(top, heading, snippetWrap, extras);

  // Measure after layout: the card is not in the document yet at this point.
  //
  // Comparing scrollHeight to clientHeight is not enough once the snippet has a
  // reserved two-line height — both come back as two lines, so an overflowing
  // snippet looks exactly like a short one and "More" never appears. So the text
  // is measured in an unclamped clone of the same width, which cannot affect the
  // layout it is measuring.
  if (snippetText) {
    requestAnimationFrame(() => {
      const probe = snippet.cloneNode(true);
      probe.classList.add("is-measuring");
      probe.style.position = "absolute";
      probe.style.visibility = "hidden";
      probe.style.width = `${snippet.clientWidth}px`;
      document.body.appendChild(probe);
      const fullHeight = probe.getBoundingClientRect().height;
      probe.remove();

      if (fullHeight - snippet.clientHeight > 1) more.hidden = false;
    });
  }
  item.appendChild(body);
  return item;
}
