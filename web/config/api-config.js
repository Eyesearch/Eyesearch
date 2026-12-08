/**
 * Single source of truth for everything that talks to the EyeSearch gateway.
 *
 * The gateway (github.com/Eyesearch/Eyesearch-Backend) exposes two contracts:
 *   GET  /v1/search?q=&limit=&page=   structured cards for this UI
 *   POST /v1/retrieve {query, format} token-optimised context for AI clients
 *
 * Nothing else in the app knows the backend URL, the limits or the error codes.
 */

/**
 * The API's own HTTPS origin. The frontend is served from GitHub Pages, which
 * cannot proxy /v1/* to the VM, so the app calls the domain directly — and it
 * has to be https://, because an HTTP request from an HTTPS page is blocked as
 * mixed content.
 *
 * Set window.EYESEARCH_API_BASE before this module loads to point a build at a
 * different gateway (a staging API, or a local stub).
 */
//: The live gateway, reached through a Cloudflare Tunnel rather than by
//: dialling the VM's address. The tunnel is https:// and terminates at
//: Cloudflare, so the page stays on one protocol and the browser does not block
//: the request as mixed content.
//:
//: The gateway answers on the VM's own DNS name. It used to be a quick
//: tunnel (`trycloudflare.com`), whose hostname is issued per process: it
//: changed when the tunnel restarted, the old name stopped resolving, and
//: search broke with no error the reader could act on — three times in three
//: days. A name that does not change with a tunnel is the whole fix.
//:
//: This is the single place the gateway is named. Everything else — the search,
//: the suggestions, the retrieve endpoint — is built from it.
//: The tunnel hostname. The VM is IPv6-only and the duckdns name resolves to
//: an AAAA record, so a browser on an IPv4-only network gets
//: ERR_ADDRESS_UNREACHABLE. Cloudflare's edge answers on both protocols and
//: dials the VM over IPv6, so this name works from anywhere.
const DEFAULT_BASE = "https://arena-port-modifications-provision.trycloudflare.com";
const LOCAL_DEV_BASE = "http://127.0.0.1:8000";

/**
 * The VM's address, for pages that are themselves served over plain HTTP.
 *
 * It is NOT a fallback for the HTTPS site. A browser blocks an http:// request
 * from an https:// page as mixed content — Chrome refuses it outright, before
 * the request leaves the machine — so pointing this at the IP from
 * eyesearch.github.io would break search rather than fix it. The same VM is
 * already reachable over TLS at DEFAULT_BASE above, which is why that stays the
 * default.
 *
 * It is used only when the page is served over http:// from somewhere that is
 * not localhost: opening the app directly from the VM, or on a machine on the
 * same network.
 */
//: Same tunnel over plain HTTP is not a thing Cloudflare offers, and the VM has
//: no IPv4 address for the old literal to point at. The constant stays for the
//: http://-served case and points at the loopback the tunnel dials.
const PLAIN_HTTP_BASE = "http://localhost:8000";

/**
 * Resolution order: an explicit runtime override, then the configured default.
 * The override is authoritative even when it is the empty string, which means
 * "same origin as this page" — that is how local development and the automated
 * UI test point the app at a stub without touching this file.
 */
function resolveBaseUrl() {
  const hasOverride =
    typeof window !== "undefined" && typeof window.EYESEARCH_API_BASE === "string";
  if (hasOverride) return String(window.EYESEARCH_API_BASE).replace(/\/+$/, "");

  // Served from a file or a dev server: the API is on this machine.
  const host = typeof location !== "undefined" ? location.hostname : "";
  if (host === "localhost" || host === "127.0.0.1") return LOCAL_DEV_BASE;

  // A page served over http:// can reach an http:// API; one served over
  // https:// cannot. The protocol of the page decides, not a preference.
  const protocol = typeof location !== "undefined" ? location.protocol : "";
  if (protocol === "http:") return PLAIN_HTTP_BASE;

  return DEFAULT_BASE.replace(/\/+$/, "");
}

export const API_CONFIG = Object.freeze({
  baseUrl: resolveBaseUrl(),
  searchPath: "/v1/search",
  retrievePath: "/v1/retrieve",
  suggestPath: "/v1/suggest",
  // The two home cards. Their sources refuse a cross-origin `fetch` from a
  // page, so the gateway reads them and we ask the gateway.
  newsPath: "/v1/feed/news",
  goldPath: "/v1/feed/gold",
  // Autocomplete is cheap but not free: a short debounce and a floor of two
  // characters keep the address bar quiet while typing.
  suggestDebounceMs: 250,
  suggestMinChars: 2,
  suggestLimit: 6,
  defaultLimit: 10,
  maxLimit: 50,
  //: How long one attempt may take. 15 s rather than 6: a mobile hotspot can
  //: spend several seconds on connection setup alone, and a timeout that fires
  //: during setup is reported to the reader as "can't reach the gateway" — which
  //: is a lie, and one they cannot act on. The retry below covers a genuine
  //: stall; this covers a slow network.
  requestTimeoutMs: 15000,
  //: One silent retry after this pause, then the error card.
  retryBackoffMs: 800,
  /** Attempts per request, including the first. A DNS miss is worth re-asking. */
  requestAttempts: 4,
});

export class ApiError extends Error {
  /**
   * @param {string} message human readable message
   * @param {{code?: string, status?: number, retryable?: boolean}} meta
   */
  constructor(message, meta = {}) {
    super(message);
    this.name = "ApiError";
    this.code = meta.code || "internal";
    this.status = meta.status || 0;
    this.retryable = meta.retryable !== false;
  }
}

/** The default window for one attempt, exported so callers can reason about it. */
export const DEFAULT_TIMEOUT_MS = 15000;

/** HTTP statuses worth trying again. A 4xx is the server saying no, and no
 *  amount of retrying changes its mind; a 5xx or a dropped connection might. */
const RETRYABLE_STATUS = new Set([408, 425, 429, 500, 502, 503, 504]);

const ERROR_TEXT = {
  bad_request: "That query could not be understood.",
  not_found: "Nothing was found for that query.",
  rate_limited: "Too many searches right now.",
  provider_unavailable: "The search providers are not responding.",
  database_error: "The search index is unavailable.",
  internal: "Something went wrong on the gateway.",
  timeout: "Search is taking longer than usual. Please retry.",
  offline: "You appear to be offline. Check your connection and retry.",
  aborted: "Search was cancelled.",
};

export function errorTextFor(code) {
  return ERROR_TEXT[code] || "The search could not be completed.";
}

export function buildSearchUrl(query, limit = API_CONFIG.defaultLimit, page = 1) {
  const params = new URLSearchParams({
    q: query,
    limit: String(Math.min(Math.max(1, limit), API_CONFIG.maxLimit)),
  });
  // Page 1 is the default the gateway already assumes, so it is omitted rather
  // than sent: one fewer parameter to keep in step with the backend.
  const pageNumber = Math.max(1, Math.trunc(Number(page) || 1));
  if (pageNumber > 1) params.set("page", String(pageNumber));
  return `${API_CONFIG.baseUrl}${API_CONFIG.searchPath}?${params.toString()}`;
}

export function buildSuggestUrl(query, limit = API_CONFIG.suggestLimit) {
  const params = new URLSearchParams({ q: query, limit: String(limit) });
  return `${API_CONFIG.baseUrl}${API_CONFIG.suggestPath}?${params.toString()}`;
}

export function buildRetrieveUrl() {
  return `${API_CONFIG.baseUrl}${API_CONFIG.retrievePath}`;
}

/** Combine a caller signal with an internal timeout signal. */
function withTimeout(signal, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException("timeout", "TimeoutError")), timeoutMs);
  const cleanup = () => clearTimeout(timer);

  if (signal) {
    if (signal.aborted) controller.abort(signal.reason);
    else signal.addEventListener("abort", () => controller.abort(signal.reason), { once: true });
  }
  return { signal: controller.signal, cleanup };
}

/**
 * One attempt. A search that fails on the gateway is retried once by `request`
 * below, so the retry lives there and this stays a single round trip.
 */
async function attemptRequest(url, options = {}) {
  const callerSignal = options.signal;
  // Per-call override, defaulting to the configured window. A caller that knows
  // its own budget — a background refresh, a test — should not have to wait out
  // the full fifteen seconds to find out.
  const timeoutMs = Number(options.timeoutMs) > 0 ? Number(options.timeoutMs) : API_CONFIG.requestTimeoutMs;
  const { signal, cleanup } = withTimeout(callerSignal, timeoutMs);
  let response;
  try {
    response = await fetch(url, { ...options, signal, headers: { Accept: "application/json", ...(options.headers || {}) } });
  } catch (error) {
    cleanup();
    // Three different failures, and the reader is told which one happened.
    // They used to share one message, so a cancelled search looked like a dead
    // gateway and a slow network looked like a bug.
    if (callerSignal && callerSignal.aborted) {
      throw new ApiError(errorTextFor("aborted"), {
        code: "aborted",
        retryable: false,
        cause: error,
      });
    }
    if (error && (error.name === "AbortError" || error.name === "TimeoutError")) {
      throw new ApiError(errorTextFor("timeout"), {
        code: "timeout",
        retryable: true,
        cause: error,
      });
    }
    // `navigator.onLine === false` is the one case where the cause is knowable
    // without asking the server.
    const offline = typeof navigator !== "undefined" && navigator.onLine === false;
    throw new ApiError(errorTextFor(offline ? "offline" : "provider_unavailable"), {
      code: offline ? "offline" : "provider_unavailable",
      retryable: true,
      cause: error,
    });
  }
  cleanup();

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = body && body.error ? body.error : {};
    // A 4xx is the server's answer, not a transient fault: retrying it only
    // doubles the wait before the reader is told the same thing.
    throw new ApiError(detail.message || `HTTP ${response.status} from the gateway.`, {
      code: detail.code || "internal",
      status: response.status,
      retryable: RETRYABLE_STATUS.has(response.status),
    });
  }
  if (body && body.error) {
    throw new ApiError(body.error.message || errorTextFor(body.error.code), {
      code: body.error.code,
      status: response.status,
      retryable: body.error.retryable !== false,
    });
  }
  return body;
}

/**
 * GET with a single silent retry.
 *
 * A gateway that is briefly saturated — the crawler holding connections, a
 * cold worker, a dropped keep-alive — usually answers on the second try. One
 * retry after a short backoff turns that into a slightly slower search instead
 * of an error card. It never retries when the caller aborted, because that
 * means the user has moved on and the answer is no longer wanted, and never
 * retries a 4xx, because the server has already answered and repeating the
 * question cannot change the answer.
 */
async function request(url, options = {}) {
  const callerAborted = () => Boolean(options.signal && options.signal.aborted);
  let lastError;

  for (let attempt = 0; attempt < API_CONFIG.requestAttempts; attempt += 1) {
    try {
      return await attemptRequest(url, options);
    } catch (error) {
      lastError = error;
      // `retryable` is the single decision now: a timeout sets it, a 4xx clears
      // it, a user abort clears it. Testing `error.name` as well meant two
      // sources of truth, and the newer errors set only the flag.
      const retryable = error instanceof ApiError ? error.retryable : true;
      if (attempt === API_CONFIG.requestAttempts - 1 || callerAborted() || !retryable) break;
      // A name that fails to resolve usually resolves on the next ask: the free
      // DNS the gateway answers on is not always prompt. One retry after 800 ms
      // was not enough for that — the page showed "not responding" and then
      // worked on the reader's own next try, which is the worst of both.
      const backoff = API_CONFIG.retryBackoffMs * 2 ** attempt;
      await new Promise((resolve) => setTimeout(resolve, backoff));
    }
  }
  throw lastError;
}

/**
 * Autocomplete completions for the search bar.
 *
 * The gateway answers in the OpenSearch suggestions shape — `[query, [items]]` —
 * so this parses that and tolerates anything else by returning no suggestions.
 *
 * @param {string} query
 * @param {{limit?: number, signal?: AbortSignal}} options
 * @returns {Promise<string[]>}
 */
export async function fetchSuggestions(query, options = {}) {
  const trimmed = String(query || "").trim();
  if (trimmed.length < API_CONFIG.suggestMinChars) return [];

  const { signal, cleanup } = withTimeout(options.signal, API_CONFIG.requestTimeoutMs);
  let response;
  try {
    response = await fetch(buildSuggestUrl(trimmed, options.limit), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal,
    });
  } catch (error) {
    cleanup();
    return []; // suggestions are a convenience: never surface an error for them
  }
  cleanup();

  if (!response.ok) return [];
  const payload = await response.json().catch(() => null);
  const items = Array.isArray(payload) && Array.isArray(payload[1]) ? payload[1] : [];
  return items
    .filter((item) => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, options.limit || API_CONFIG.suggestLimit);
}

/**
 * Structured results for the UI.
 * @param {string} query
 * @param {{limit?: number, signal?: AbortSignal}} options
 * @returns {Promise<{query: string, results: Array<object>, took_ms?: number, degraded?: boolean,
 *   cache_hit?: boolean, providers?: Record<string, number>, failed_providers?: string[],
 *   total_estimate?: number}>}
 */
/**
 * The newest headlines, as the gateway read them.
 *
 * @param {{lang?: string, limit?: number, signal?: AbortSignal}} options
 * @returns {Promise<Array<{title: string, url: string, thumbnail: string, channel: string, published: string}>>}
 */
export async function fetchNews(options = {}) {
  const params = new URLSearchParams();
  if (options.lang) params.set("lang", options.lang);
  if (Number(options.limit) > 0) params.set("limit", String(Math.min(Number(options.limit), 20)));
  const suffix = params.toString() ? `?${params.toString()}` : "";
  const payload = await request(`${API_CONFIG.baseUrl}${API_CONFIG.newsPath}${suffix}`, {
    method: "GET",
    signal: options.signal,
    timeoutMs: options.timeoutMs,
  });
  return Array.isArray(payload.items) ? payload.items : [];
}

/**
 * The gold rate, computed by the gateway from a quote and a rate.
 *
 * @param {{signal?: AbortSignal}} options
 */
export async function fetchGold(options = {}) {
  const payload = await request(`${API_CONFIG.baseUrl}${API_CONFIG.goldPath}`, {
    method: "GET",
    signal: options.signal,
    timeoutMs: options.timeoutMs,
  });
  const per10g24 = Number(payload.per_10g_24k);
  const per10g22 = Number(payload.per_10g_22k);
  if (!Number.isFinite(per10g24) || !Number.isFinite(per10g22)) {
    throw new ApiError("bad_response", "The gateway did not send a rate.", 502);
  }
  return {
    per10g24,
    per10g22,
    asOf: typeof payload.as_of === "string" ? payload.as_of : "",
  };
}

export async function searchWeb(query, options = {}) {
  const payload = await request(buildSearchUrl(query, options.limit, options.page), {
    method: "GET",
    signal: options.signal,
    timeoutMs: options.timeoutMs,
  });
  return {
    query: typeof payload.query === "string" ? payload.query : query,
    results: Array.isArray(payload.results) ? payload.results : [],
    // The knowledge panel. These were being dropped here, so the renderer that
    // draws the hero and the chips never received them — the panel was built,
    // tested against its own renderer, and never reached a reader.
    // When the pages in this page of results were crawled. An index cannot
    // promise a page is current, so it says how old it is instead.
    indexed_at: typeof payload.indexed_at === "string" ? payload.indexed_at : null,
    knowledge_cards: Array.isArray(payload.knowledge_cards) ? payload.knowledge_cards : [],
    primary_card:
      payload.primary_card && typeof payload.primary_card === "object" ? payload.primary_card : null,
    blend: payload.blend && typeof payload.blend === "object" ? payload.blend : null,
    took_ms: typeof payload.took_ms === "number" ? payload.took_ms : undefined,
    degraded: payload.degraded === true,
    cache_hit: payload.cache_hit === true,
    providers: payload.providers && typeof payload.providers === "object" ? payload.providers : {},
    failed_providers: Array.isArray(payload.failed_providers) ? payload.failed_providers : [],
    total_estimate: typeof payload.total_estimate === "number" ? payload.total_estimate : undefined,
  };
}

/**
 * Token-optimised context for the AI tab: the same results without the
 * presentation fields, which is exactly what an LLM client needs.
 * @param {string} query
 * @param {{limit?: number, signal?: AbortSignal}} options
 */
export async function retrieveContext(query, options = {}) {
  const limit = Math.min(Math.max(1, options.limit || API_CONFIG.defaultLimit), API_CONFIG.maxLimit);
  const payload = await request(buildRetrieveUrl(), {
    method: "POST",
    signal: options.signal,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, format: "json", limit }),
  });
  return {
    query: typeof payload.query === "string" ? payload.query : query,
    results: Array.isArray(payload.results) ? payload.results : [],
    degraded: payload.degraded === true,
    providers: payload.providers && typeof payload.providers === "object" ? payload.providers : {},
    failed_providers: Array.isArray(payload.failed_providers) ? payload.failed_providers : [],
  };
}
