"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import {
  loadGa,
  readConsent,
  shouldLoadGa,
  storeConsent,
  trackGaEvent,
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
  const [override, setOverride] = useState<ConsentChoice | null>(null);
  const choice = override ?? stored;

  useEffect(() => {
    if (shouldLoadGa(choice)) loadGa();
  }, [choice]);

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
        recusar.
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
