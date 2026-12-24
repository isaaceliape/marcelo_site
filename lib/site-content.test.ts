import { describe, expect, it } from "vitest";
import {
  DEFAULT_CONTENT,
  heroTitleInline,
  resolveContent,
  servicesSentence,
} from "./site-content";

const FEED = {
  version: 1,
  updatedAt: "2026-12-24T00:00:00.000Z",
  hero: { title: "Novo título", subtitle: "Novo subtítulo", ctaLabel: "Marque já" },
  about: { title: "Sobre novo", text: "Texto novo." },
  services: [{ name: "Limpeza", description: "Descrição da limpeza." }],
  clinic: {
    phoneDisplay: "+55 11 90000-0000",
    whatsappE164: "5511900000000",
    email: "novo@exemplo.com.br",
    addressLine: "Rua Nova, 100",
    addressDetail: "Bairro Novo",
  },
  hours: { weekdays: "Seg a sex · 08h–17h", saturday: "Sábado · 08h–12h", sunday: "Domingo · Fechado" },
  photos: { hero: "https://exemplo.com/hero.jpg", clinic: null, portrait: null },
};

describe("resolveContent (fallback/merge do feed do CMS)", () => {
  it("sem feed (null/undefined/não-objeto) devolve os defaults", () => {
    expect(resolveContent(null)).toEqual(DEFAULT_CONTENT);
    expect(resolveContent(undefined)).toEqual(DEFAULT_CONTENT);
    expect(resolveContent("x")).toEqual(DEFAULT_CONTENT);
    expect(resolveContent(42)).toEqual(DEFAULT_CONTENT);
    expect(resolveContent([])).toEqual(DEFAULT_CONTENT);
  });

  it("feed completo vence campo a campo", () => {
    const c = resolveContent(FEED);
    expect(c.hero.title).toBe("Novo título");
    expect(c.hero.ctaLabel).toBe("Marque já");
    expect(c.about.text).toBe("Texto novo.");
    expect(c.services).toEqual(FEED.services);
    expect(c.clinic.email).toBe("novo@exemplo.com.br");
    expect(c.hours.sunday).toBe("Domingo · Fechado");
    expect(c.photos.hero).toBe("https://exemplo.com/hero.jpg");
    expect(c.photos.clinic).toBeNull();
  });

  it("campos vazios/ausentes caem para o default, preenchidos vencem", () => {
    const c = resolveContent({
      hero: { title: "  ", subtitle: "Só subtítulo" },
      clinic: { email: "" },
      hours: { weekdays: "Seg a sex · 10h–19h" },
    });
    expect(c.hero.title).toBe(DEFAULT_CONTENT.hero.title);
    expect(c.hero.subtitle).toBe("Só subtítulo");
    expect(c.clinic.email).toBe(DEFAULT_CONTENT.clinic.email);
    expect(c.hours.weekdays).toBe("Seg a sex · 10h–19h");
    expect(c.hours.saturday).toBe(DEFAULT_CONTENT.hours.saturday);
  });

  it("services vazio/inválido mantém a lista default; item inválido é filtrado", () => {
    expect(resolveContent({ services: [] }).services).toEqual(DEFAULT_CONTENT.services);
    expect(resolveContent({ services: [{ name: "X" }] }).services).toEqual(
      DEFAULT_CONTENT.services,
    );
    expect(
      resolveContent({
        services: [
          { name: "Ok", description: "Válido" },
          { name: "", description: "inválido" },
          "lixo",
        ],
      }).services,
    ).toEqual([{ name: "Ok", description: "Válido" }]);
  });

  it("photos: string vazia vira null (usa imagem empacotada)", () => {
    const c = resolveContent({ photos: { hero: "", clinic: "  ", portrait: 7 } });
    expect(c.photos).toEqual({ hero: null, clinic: null, portrait: null });
  });

  it("shapes parciais aninhados não quebram", () => {
    const c = resolveContent({ hero: "não-objeto", clinic: null, photos: [] });
    expect(c).toEqual(DEFAULT_CONTENT);
  });
});

describe("defaults reproduzem os textos atuais do site", () => {
  it("contato e horários batem com o hardcoded", () => {
    expect(DEFAULT_CONTENT.clinic.phoneDisplay).toBe("+55 11 96991-8002");
    expect(DEFAULT_CONTENT.clinic.whatsappE164).toBe("5511969918002");
    expect(DEFAULT_CONTENT.clinic.email).toBe(
      "marcelogoncalvesodontologia@gmail.com",
    );
    expect(DEFAULT_CONTENT.clinic.addressLine).toBe(
      "R. Benedito Fernandes, 545 · Sala 406",
    );
    expect(DEFAULT_CONTENT.hours.weekdays).toBe("Segunda a sexta · 09h–18h");
    expect(DEFAULT_CONTENT.hours.saturday).toBe("Sábado · 09h–13h");
    expect(DEFAULT_CONTENT.services).toHaveLength(7);
  });

  it("derivações de metadata batem com as descrições atuais", () => {
    expect(servicesSentence(DEFAULT_CONTENT.services)).toBe(
      "Clínica geral, dentística, ortodontia, endodontia, cirurgia, prótese e implantodontia",
    );
    expect(heroTitleInline(DEFAULT_CONTENT.hero.title)).toBe(
      "Cuidado individualizado, resultados naturais.",
    );
  });
});
