// Google Analytics 4 behind LGPD consent: GA loads only after the visitor
// accepts the banner (see app/ConsentAnalytics.tsx). The measurement ID is
// public by design (it ships in the page), so it lives here as a constant.
export const GA_MEASUREMENT_ID = "G-PXXJE5KEG8";

export const CONSENT_STORAGE_KEY = "ga-consent";

export type ConsentChoice = "accepted" | "refused";

type StorageLike = Pick<Storage, "getItem" | "setItem"> & {
  removeItem?: (key: string) => void;
};

export const REOPEN_CONSENT_EVENT = "ga-consent:reopen";

export function readConsent(storage: StorageLike): ConsentChoice | null {
  try {
    const value = storage.getItem(CONSENT_STORAGE_KEY);
    return value === "accepted" || value === "refused" ? value : null;
  } catch {
    return null;
  }
}

export function storeConsent(
  storage: StorageLike,
  choice: ConsentChoice
): void {
  try {
    storage.setItem(CONSENT_STORAGE_KEY, choice);
  } catch {
    // Private mode / storage unavailable: banner simply returns next visit.
  }
}

/** Forget the stored choice so the banner is shown again. */
export function clearConsent(storage: StorageLike): void {
  try {
    storage.removeItem?.(CONSENT_STORAGE_KEY);
  } catch {
    // Private mode / storage unavailable: nothing to clear.
  }
}

export function shouldLoadGa(choice: ConsentChoice | "pending" | null): boolean {
  return choice === "accepted";
}

type GtagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

/**
 * Fire a GA4 event, but only when the visitor accepted consent and gtag has
 * been loaded. Safe to call unconditionally from any client code.
 */
export function trackGaEvent(
  name: string,
  params?: Record<string, unknown>,
  win: GtagWindow | undefined = typeof window !== "undefined"
    ? (window as GtagWindow)
    : undefined
): boolean {
  if (!win) return false;
  if (!shouldLoadGa(readConsent(win.localStorage))) return false;
  if (typeof win.gtag !== "function") return false;
  win.gtag("event", name, params ?? {});
  return true;
}

/**
 * Inject gtag.js and configure GA4 (sends the initial page_view).
 * Idempotent: a second call is a no-op. Only call after consent.
 */
export function loadGa(
  win: GtagWindow = window as GtagWindow,
  doc: Document = document
): boolean {
  if (typeof win.gtag === "function") return false;

  win.dataLayer = win.dataLayer ?? [];
  // GTM only processes dataLayer entries pushed as an arguments object,
  // exactly like the official gtag.js snippet.
  const gtag = function () {
    // eslint-disable-next-line prefer-rest-params
    win.dataLayer?.push(arguments);
  } as (...args: unknown[]) => void;
  win.gtag = gtag;

  const script = doc.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  doc.head.appendChild(script);

  gtag("js", new Date());
  gtag("config", GA_MEASUREMENT_ID, { anonymize_ip: true });
  return true;
}

type DisableWindow = GtagWindow & Record<string, unknown>;

/** GA cookie names for this property (`_ga` plus the per-property cookie). */
export function gaCookieNames(): string[] {
  return ["_ga", `_ga_${GA_MEASUREMENT_ID.replace(/^G-/, "")}`];
}

/**
 * Delete the GA cookies on this host and its parent domains (GA sets them
 * on the registrable domain, e.g. .marcelogoncalvesodonto.com.br).
 */
export function deleteGaCookies(
  doc: Document = document,
  hostname: string = window.location.hostname
): void {
  const domains = new Set<string>(["", hostname, `.${hostname}`]);
  const parts = hostname.split(".");
  for (let i = 1; i < parts.length - 1; i++) {
    const parent = parts.slice(i).join(".");
    domains.add(parent);
    domains.add(`.${parent}`);
  }
  for (const name of gaCookieNames()) {
    for (const domain of domains) {
      doc.cookie =
        `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/` +
        (domain ? `; domain=${domain}` : "");
    }
  }
}

const GA_NETWORK_RE = /google-analytics\.com|googletagmanager\.com/;
type BlockedNetwork = {
  sendBeacon?: Navigator["sendBeacon"];
  fetch?: typeof fetch;
};
let blockedNetwork: BlockedNetwork | null = null;

/**
 * GTM batches enhanced-measurement events (e.g. scroll) and flushes them
 * on pagehide, ignoring ga-disable/consent-denied for already-queued
 * hits. To make withdrawal airtight in this session, block the network
 * paths GA uses until the visitor accepts again.
 */
export function blockGaNetwork(win: DisableWindow): void {
  if (blockedNetwork) return;
  const nav = win.navigator as Navigator | undefined;
  blockedNetwork = { sendBeacon: nav?.sendBeacon, fetch: win.fetch };
  if (nav && typeof nav.sendBeacon === "function") {
    const original = nav.sendBeacon.bind(nav);
    nav.sendBeacon = (url: string | URL, data?: BodyInit | null) =>
      GA_NETWORK_RE.test(String(url)) ? true : original(url, data);
  }
  if (typeof win.fetch === "function") {
    const originalFetch = win.fetch.bind(win);
    win.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      const url =
        typeof input === "string" || input instanceof URL
          ? String(input)
          : input.url;
      if (GA_NETWORK_RE.test(url)) {
        return Promise.resolve(new Response(null, { status: 204 }));
      }
      return originalFetch(input, init);
    }) as typeof fetch;
  }
}

export function unblockGaNetwork(win: DisableWindow): void {
  if (!blockedNetwork) return;
  const nav = win.navigator as Navigator | undefined;
  if (nav && blockedNetwork.sendBeacon) {
    nav.sendBeacon = blockedNetwork.sendBeacon;
  }
  if (blockedNetwork.fetch) win.fetch = blockedNetwork.fetch;
  blockedNetwork = null;
}

/**
 * Withdraw consent after a previous accept: stop GA in this session
 * (ga-disable flag, honoured by gtag.js before any collect) and delete
 * its cookies. Future visits never load GA while choice is "refused".
 */
export function withdrawGa(
  win: DisableWindow = window as unknown as DisableWindow,
  doc: Document = document
): void {
  // Deny consent first so gtag drops anything queued but not yet sent
  // (e.g. an enhanced-measurement scroll event flushed on pagehide).
  win.gtag?.("consent", "update", { analytics_storage: "denied" });
  win[`ga-disable-${GA_MEASUREMENT_ID}`] = true;
  blockGaNetwork(win);
  deleteGaCookies(doc, win.location?.hostname ?? "");
}

/**
 * Re-accept after a withdrawal in the same session: clear the disable
 * flag and, if gtag already loaded earlier, re-configure so a page_view
 * fires again. Returns false when GA was never loaded (caller loadGa()s).
 */
export function reactivateGa(
  win: DisableWindow = window as unknown as DisableWindow
): boolean {
  delete win[`ga-disable-${GA_MEASUREMENT_ID}`];
  unblockGaNetwork(win);
  if (typeof win.gtag !== "function") return false;
  win.gtag("consent", "update", { analytics_storage: "granted" });
  win.gtag("config", GA_MEASUREMENT_ID, { anonymize_ip: true });
  return true;
}
