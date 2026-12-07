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
  searchLabel: "Search",
  searchPlaceholder: "Search the web…",
  searchHint: "Press Enter to run a search. / focuses the field, Esc clears it.",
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
  // ---- menu ----
  menuOpen: "Menu",
  menuBack: "Back",
  menuSettings: "Settings",
  menuNotifications: "Notifications",
  menuDataPrivacy: "Data & Privacy",
  menuPrivacyPolicy: "Privacy Policy",
  menuSecurity: "Security",
  menuTerms: "Terms of Use",
  menuAbout: "About",

  // Data & Privacy
  dataPrivacyLede: "What we hold, in three lines, before the policy in full.",
  dataPrivacyQueries: "Searches",
  dataPrivacyQueriesBody: "The words you typed and when. Not who typed them.",
  dataPrivacyHistory: "History",
  dataPrivacyHistoryBody: "Kept in this browser only. Clearing it removes it here and nowhere else, because it was never anywhere else.",
  dataPrivacyKeys: "API keys",
  dataPrivacyKeysBody: "Stored as a hash. A key is shown once, when it is issued, and never again.",

  // Privacy Policy
  privacyUpdated: "Last updated 8 December 2026.",
  privacyCollectHeading: "What we collect",
  privacyCollectBody: "The query text, the time, and the response code. Not your name, not your address, and no cookie that outlives the session.",
  privacyUseHeading: "What we do with it",
  privacyUseBody: "We count it, to see which queries return nothing, so the crawl can be pointed at what people actually ask for.",
  privacyNeverHeading: "What we never do",
  privacyNeverBody: "Sell it, share it with an advertiser, or attach it to an identity.",
  privacyRightsHeading: "Your rights",
  privacyRightsBody: "Ask for a copy, ask for deletion, or ask what we hold. We answer within thirty days.",

  // Security
  securityTransportHeading: "Transport",
  securityTransportBody: "TLS on every endpoint. API keys travel in a header, never in a URL, so they do not end up in a log or a referrer.",
  securityKeysHeading: "Keys",
  securityKeysBody: "Stored as a SHA-256 hash. The plain key exists once, at the moment it is issued.",
  securityIsolationHeading: "Isolation",
  securityIsolationBody: "The crawler and the API use separate connection pools, so a crawl burst cannot starve a search.",
  securityReportHeading: "Reporting a problem",
  securityReportBody: "Write to security@indoworkspace.in. We acknowledge within two working days.",

  // Terms of Use
  termsGetHeading: "What you get",
  termsGetBody: "A ranked list of pages we crawled, with the date we crawled them.",
  termsNotPromiseHeading: "What we do not promise",
  termsNotPromiseBody: "That a page is current, or that it says what you hoped. Every card carries its date for exactly that reason.",
  termsLimitsHeading: "Rate limits",
  termsLimitsBody: "Sixty requests a minute per key on the browser endpoints. Exceeding it returns 429 for a while, not a ban.",
  termsAttributionHeading: "Attribution",
  termsAttributionBody: "Quote the page, not us. The source is on every card.",

  // About
  aboutLede: "EyeSearch is a search index of the Indian web, built and run by Indo Workspace.",
  aboutPages: "Pages indexed",
  aboutSites: "Sites",
  aboutCrawled: "Crawled",
  aboutCrawledValue: "India only, by design",
  aboutBuiltBy: "Built by",

  // Settings
  settingsLede: "Stored on this device. Nothing here is sent anywhere.",
  settingsSafeSearch: "Safe search",
  settingsSafeSearchBody: "Hide adult results",
  settingsPerPage: "Twenty results per page",
  settingsPerPageBody: "Off shows ten, the default",
  settingsNewTab: "Open links in a new tab",
  settingsNewTabBody: "Leaves the results where they are",

  // Notifications
  notificationsLede: "Off by default. Each switch says exactly what would arrive.",
  notificationsNewPages: "New pages from sites you follow",
  notificationsNewPagesBody: "When a followed domain is crawled again",
  notificationsIndex: "Index notices",
  notificationsIndexBody: "Downtime, outages, re-crawls",
  notificationsProduct: "Product updates",
  notificationsProductBody: "Occasional, no more than monthly",

  gold: "Gold rate",
  goldLoading: "Fetching today's rate…",
  goldUnavailable: "The gold rate could not be fetched right now.",
  goldPer10g: "per 10 grams, 24K",
  gold22k: "22K:",
  goldAsOf: "As of",
  retry: "Try again",
};
