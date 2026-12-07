/**
 * menu/language-selector — English copy.
 *
 * The UI is English-only, so this module is now just the string table every
 * other module reads through `t(key)`. The folder and file name are kept so the
 * module layout stays stable; there is no switcher UI and nothing to persist.
 *
 * `onLangChange` and `getLang` remain as inert shims because modules subscribe
 * at mount time; they never fire and always report "en".
 */

export function t(key) {
  return Object.prototype.hasOwnProperty.call(STRINGS, key) ? STRINGS[key] : key;
}

export function getLang() {
  return "en";
}

/** @returns {() => void} unsubscribe (a no-op: the language never changes) */
export function onLangChange() {
  return () => {};
}

const STRINGS = {
  tagline: "One query. The whole web. Clean results for people and agents.",
  searchLabel: "Search",
  searchPlaceholder: "Search the web…",
  searchHint: "Press Enter or the search button to run a search. / focuses the field, Esc clears it.",
  suggestions: "Suggestions",
  clear: "Clear search",
  mic: "Voice search",
  micListening: "Listening…",
  micUnsupported: "Voice search needs Chrome or Edge.",
  micDenied: "Microphone permission was denied.",
  micFailed: "Voice search did not work.",
  lens: "Search by image",
  lensNotImage: "That file is not an image.",
  lensNotice:
    "“{name}” is ready, but visual search is not available on the gateway yet — image queries need a vision endpoint the backend does not have. Type a description instead.",
  quickLinks: "Quick links",
  weather: "Weather",
  weatherLoading: "Loading weather…",
  weatherUnavailable: "Weather is unavailable right now.",
  news: "Live headlines",
  newsUnavailable: "Headlines are unavailable right now.",
  seeMore: "See more headlines",
  accountTitle: "Account",
  accountBody: "Sign-in is not wired up yet. Everything here works without an account.",
  signIn: "Sign in (coming soon)",
  historyTitle: "Recent searches",
  historyEmpty: "No searches yet on this device.",
  clearHistory: "Clear history",
  openHistory: "View all history",
  historyCleared: "Search history cleared.",
  remove: "Remove",
  tabAll: "All",
  tabAI: "AI Mode",
  tabAIHint: "Ask a question and get a conversational answer",
  aiPlaceholder: "Ask a follow-up…",
  aiThinking: "Thinking…",
  aiSources: "Sources",
  aiModeOffline: "AI Mode needs the gateway; showing indexed sources instead.",
  aiNewChat: "New question",
  resultsFor: "Results for",
  foundIn: "found in",
  result: "result",
  results: "results",
  cached: "Cached",
  partial: "Partial results",
  providers: "Sources",
  noResultsTitle: "No results",
  noResultsFor: 'No results found for "{{query}}"',
  noResultsBody: "Try different words, a shorter query, or check the spelling.",
  // The index knows a scheme exists and which site publishes it, even when it
  // cannot read that site. Saying so is a better answer than "no results": the
  // reader can go there, and the page is not claimed to be missing.
  officialTitle: "This is published on {{domain}}",
  officialBody: "We cannot read that site at the moment, so we have nothing to quote from it. The answer is not that it does not exist.",
  officialOpen: "Open {{domain}}",
  degradedNotice: "Some providers did not respond, so these results may be incomplete.",
  more: "More",
  less: "Less",
  showLess: "Show less",
  errorTitle: "Search failed",
  errorBody: "The search could not be completed.",
  retry: "Try again",
};
