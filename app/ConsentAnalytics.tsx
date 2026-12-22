"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  REOPEN_CONSENT_EVENT,
  clearConsent,
  loadGa,
  readConsent,
  reactivateGa,
  shouldLoadGa,
  storeConsent,
  trackGaEvent,
  withdrawGa,
  type ConsentChoice,
} from "./analytics-consent";
import styles from "./ConsentAnalytics.module.css";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function getSnapshot(): ConsentChoice | "pending" {
  return readConsent(window.localStorage) ?? "pending";
}

function getServerSnapshot(): null {
  return null;
}

/**
 * LGPD consent banner + Google Analytics 4.
 * GA (gtag.js) is injected only after the visitor clicks "Aceitar";
 * before a choice, and after "Recusar", no Google requests are made.
 */
export default function ConsentAnalytics() {
  // null during SSR/first paint (no banner flash for returning visitors).
  const stored = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [override, setOverride] = useState<ConsentChoice | "pending" | null>(
    null
  );
  const choice = override ?? stored;

  useEffect(() => {
    if (shouldLoadGa(choice)) loadGa();
  }, [choice]);

  // Footer "Preferências de cookies" reopens the banner so the visitor
  // can change or withdraw their choice at any time.
  useEffect(() => {
    const reopen = () => {
      clearConsent(window.localStorage);
      setOverride("pending");
    };
    window.addEventListener(REOPEN_CONSENT_EVENT, reopen);
    return () => window.removeEventListener(REOPEN_CONSENT_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (choice !== "accepted") return;
    const onClick = (event: MouseEvent) => {
      const anchor = (event.target as HTMLElement).closest?.("a");
      const href = anchor?.getAttribute("href") ?? "";
      if (href.includes("api.whatsapp.com") || href.includes("wa.me/")) {
        trackGaEvent("contact_whatsapp", { link_url: href });
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [choice]);

  const decide = (next: ConsentChoice) => {
    storeConsent(window.localStorage, next);
    if (next === "refused") {
      // Withdrawal after a previous accept: stop GA now, delete cookies.
      withdrawGa();
    } else if (!reactivateGa()) {
      loadGa();
    }
    setOverride(next);
  };

  if (choice !== "pending") return null;

  return (
    <div
      className={styles.banner}
      role="dialog"
      aria-label="Consentimento de cookies de análise"
    >
      <p className={styles.text}>
        Usamos cookies de análise (Google Analytics) para entender como o
        site é usado e melhorar nosso atendimento. Você pode aceitar ou
        recusar. <a href="/privacidade" className={styles.more}>Saiba mais</a>
      </p>
      <div className={styles.actions}>
        <button
          type="button"
          className={styles.accept}
          onClick={() => decide("accepted")}
        >
          Aceitar
        </button>
        <button
          type="button"
          className={styles.refuse}
          onClick={() => decide("refused")}
        >
          Recusar
        </button>
      </div>
    </div>
  );
}

/**
 * Footer link that reopens the consent banner (change/withdraw choice).
 * Dispatches an event ConsentAnalytics listens for; works on any page
 * because the banner lives in the root layout.
 */
export function CookiePreferencesButton() {
  return (
    <button
      type="button"
      className={styles.prefsButton}
      onClick={() => window.dispatchEvent(new Event(REOPEN_CONSENT_EVENT))}
    >
      Preferências de cookies
    </button>
  );
}
