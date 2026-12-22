import { describe, expect, it } from "vitest";
import { resolveBooking } from "./booking-flag";

const URL = "https://marcelo-clinic-crm.vercel.app/agendar";

describe("resolveBooking (feature flag, fail-closed)", () => {
  it("oculta sem a flag, mesmo com URL definida", () => {
    expect(resolveBooking({ NEXT_PUBLIC_BOOKING_URL: URL })).toEqual({
      enabled: false, bookingUrl: "", href: "#contact",
    });
  });
  it("oculta com flag false", () => {
    expect(resolveBooking({ NEXT_PUBLIC_BOOKING_ENABLED: "false", NEXT_PUBLIC_BOOKING_URL: URL }).enabled).toBe(false);
  });
  it("oculta com valores não exatos (typo/maiúsculas/espaço)", () => {
    for (const v of ["TRUE", " true", "true ", "1", "yes", ""]) {
      expect(resolveBooking({ NEXT_PUBLIC_BOOKING_ENABLED: v, NEXT_PUBLIC_BOOKING_URL: URL }).enabled).toBe(false);
    }
  });
  it("oculta com flag true mas sem URL", () => {
    expect(resolveBooking({ NEXT_PUBLIC_BOOKING_ENABLED: "true" })).toEqual({
      enabled: false, bookingUrl: "", href: "#contact",
    });
  });
  it("mostra só com flag true exata + URL", () => {
    expect(resolveBooking({ NEXT_PUBLIC_BOOKING_ENABLED: "true", NEXT_PUBLIC_BOOKING_URL: URL })).toEqual({
      enabled: true, bookingUrl: URL, href: "#agendar",
    });
  });
});
