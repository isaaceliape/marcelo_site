// Google Analytics 4 behind LGPD consent: GA loads only after the visitor
// accepts the banner (see app/ConsentAnalytics.tsx). The measurement ID is
// public by design (it ships in the page), so it lives here as a constant.
export const GA_MEASUREMENT_ID = "G-PXXJE5KEG8";

export const CONSENT_STORAGE_KEY = "ga-consent";

export type ConsentChoice = "accepted" | "refused";

type StorageLike = Pick<Storage, "getItem" | "setItem">;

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
