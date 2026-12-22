import { describe, expect, it, vi } from "vitest";
import {
  CONSENT_STORAGE_KEY,
  GA_MEASUREMENT_ID,
  clearConsent,
  deleteGaCookies,
  gaCookieNames,
  loadGa,
  readConsent,
  reactivateGa,
  shouldLoadGa,
  storeConsent,
  trackGaEvent,
  blockGaNetwork,
  unblockGaNetwork,
  withdrawGa,
} from "./analytics-consent";

function fakeStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => {
      map.set(key, value);
    },
    removeItem: (key: string) => {
      map.delete(key);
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

describe("reopen / withdraw consent", () => {
  it("clearConsent forgets the stored choice so the banner reshows", () => {
    const storage = fakeStorage({ [CONSENT_STORAGE_KEY]: "accepted" });
    clearConsent(storage);
    expect(readConsent(storage)).toBeNull();
  });

  it("names both GA cookies for this property", () => {
    expect(gaCookieNames()).toEqual(["_ga", "_ga_PXXJE5KEG8"]);
  });

  it("deleteGaCookies expires both cookies on host and parent domains", () => {
    const written: string[] = [];
    const doc = {
      set cookie(value: string) {
        written.push(value);
      },
    } as unknown as Document;
    deleteGaCookies(doc, "www.marcelogoncalvesodonto.com.br");
    for (const name of ["_ga", "_ga_PXXJE5KEG8"]) {
      expect(
        written.some(
          (c) =>
            c.startsWith(`${name}=;`) &&
            c.includes("expires=Thu, 01 Jan 1970") &&
            c.includes("domain=.marcelogoncalvesodonto.com.br")
        )
      ).toBe(true);
    }
  });

  it("withdrawGa sets the ga-disable flag and deletes cookies", () => {
    const written: string[] = [];
    const doc = {
      set cookie(value: string) {
        written.push(value);
      },
    } as unknown as Document;
    const win = {
      location: { hostname: "www.marcelogoncalvesodonto.com.br" },
    } as unknown as Window & Record<string, unknown>;
    withdrawGa(win, doc);
    expect(win[`ga-disable-${GA_MEASUREMENT_ID}`]).toBe(true);
    expect(written.length).toBeGreaterThan(0);
  });

  it("reactivateGa clears the flag and re-configures when gtag exists", () => {
    const gtag = vi.fn();
    const win = {
      gtag,
      [`ga-disable-${GA_MEASUREMENT_ID}`]: true,
    } as unknown as Window & Record<string, unknown>;
    expect(reactivateGa(win)).toBe(true);
    expect(win[`ga-disable-${GA_MEASUREMENT_ID}`]).toBeUndefined();
    expect(gtag).toHaveBeenCalledWith("config", GA_MEASUREMENT_ID, {
      anonymize_ip: true,
    });
  });

  it("reactivateGa returns false when GA never loaded", () => {
    const win = {} as Window & Record<string, unknown>;
    expect(reactivateGa(win)).toBe(false);
  });
});

describe("blockGaNetwork", () => {
  it("blocks GA beacons/fetch after withdraw and restores on unblock", async () => {
    const beacon = vi.fn(() => true);
    const fetchFn = vi.fn(async () => new Response(null, { status: 200 }));
    const win = {
      navigator: { sendBeacon: beacon },
      fetch: fetchFn,
    } as unknown as Window & Record<string, unknown>;
    blockGaNetwork(win);
    const nav = win.navigator as Navigator;
    expect(
      nav.sendBeacon("https://region1.google-analytics.com/g/collect")
    ).toBe(true);
    expect(beacon).not.toHaveBeenCalled();
    expect(nav.sendBeacon("https://example.com/hook")).toBe(true);
    expect(beacon).toHaveBeenCalledTimes(1);
    const res = await win.fetch(
      "https://www.google-analytics.com/g/collect"
    );
    expect(res.status).toBe(204);
    expect(fetchFn).not.toHaveBeenCalled();
    unblockGaNetwork(win);
    expect(nav.sendBeacon).toBe(beacon);
    expect(win.fetch).toBe(fetchFn);
  });
});
