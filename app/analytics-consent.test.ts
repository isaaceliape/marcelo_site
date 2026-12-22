import { describe, expect, it, vi } from "vitest";
import {
  CONSENT_STORAGE_KEY,
  GA_MEASUREMENT_ID,
  loadGa,
  readConsent,
  shouldLoadGa,
  storeConsent,
  trackGaEvent,
} from "./analytics-consent";

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    map,
  };
}

describe("consent storage", () => {
  it("returns null when no choice is stored", () => {
    expect(readConsent(fakeStorage())).toBeNull();
  });

  it("persists and reads back accept and refuse", () => {
    const storage = fakeStorage();
    storeConsent(storage, "accepted");
    expect(storage.map.get(CONSENT_STORAGE_KEY)).toBe("accepted");
    expect(readConsent(storage)).toBe("accepted");

    storeConsent(storage, "refused");
    expect(readConsent(storage)).toBe("refused");
  });

  it("ignores unknown stored values", () => {
    const storage = fakeStorage({ [CONSENT_STORAGE_KEY]: "maybe" });
    expect(readConsent(storage)).toBeNull();
  });

  it("survives storage that throws (private mode)", () => {
    const storage = {
      getItem: () => {
        throw new Error("denied");
      },
      setItem: () => {
        throw new Error("denied");
      },
    };
    expect(readConsent(storage)).toBeNull();
    expect(() => storeConsent(storage, "accepted")).not.toThrow();
  });
});

describe("shouldLoadGa", () => {
  it("loads GA only after accept", () => {
    expect(shouldLoadGa("accepted")).toBe(true);
    expect(shouldLoadGa("refused")).toBe(false);
    expect(shouldLoadGa(null)).toBe(false);
  });
});

describe("loadGa", () => {
  function fakeDom() {
    const appended: Array<{ async?: boolean; src?: string }> = [];
    const doc = {
      createElement: () => ({}) as { async?: boolean; src?: string },
      head: {
        appendChild: (el: { async?: boolean; src?: string }) => {
          appended.push(el);
        },
      },
    };
    return { doc: doc as unknown as Document, appended };
  }

  it("injects gtag.js and configures the measurement ID", () => {
    const { doc, appended } = fakeDom();
    const win = {} as Window & {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
    };

    expect(loadGa(win, doc)).toBe(true);
    expect(appended).toHaveLength(1);
    expect(appended[0].async).toBe(true);
    expect(appended[0].src).toBe(
      `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`
    );
    expect(win.dataLayer).toHaveLength(2);
    expect(Array.from(win.dataLayer?.[1] as ArrayLike<unknown>)).toEqual([
      "config",
      GA_MEASUREMENT_ID,
      { anonymize_ip: true },
    ]);
  });

  it("is idempotent", () => {
    const { doc, appended } = fakeDom();
    const win = {} as Window & {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
    };
    loadGa(win, doc);
    expect(loadGa(win, doc)).toBe(false);
    expect(appended).toHaveLength(1);
  });
});

describe("trackGaEvent", () => {
  function fakeWindow(choice: string | null, withGtag = true) {
    const gtag = vi.fn();
    const storage = fakeStorage(
      choice ? { [CONSENT_STORAGE_KEY]: choice } : {}
    );
    const win = {
      localStorage: storage,
      ...(withGtag ? { gtag } : {}),
    } as unknown as Window & { gtag?: (...args: unknown[]) => void };
    return { win, gtag };
  }

  it("fires the event after accept", () => {
    const { win, gtag } = fakeWindow("accepted");
    expect(trackGaEvent("generate_lead", { method: "form" }, win)).toBe(true);
    expect(gtag).toHaveBeenCalledWith("event", "generate_lead", {
      method: "form",
    });
  });

  it("does not fire before a choice or after refuse", () => {
    for (const choice of [null, "refused"]) {
      const { win, gtag } = fakeWindow(choice);
      expect(trackGaEvent("generate_lead", {}, win)).toBe(false);
      expect(gtag).not.toHaveBeenCalled();
    }
  });

  it("does not fire when gtag has not loaded", () => {
    const { win } = fakeWindow("accepted", false);
    expect(trackGaEvent("generate_lead", {}, win)).toBe(false);
  });
});
