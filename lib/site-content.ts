// Conteúdo do site gerenciável pelo CMS do CRM (Feature 55/56).
//
// O CRM expõe GET {CRM_CONTENT_URL}/api/site-content com o contrato
// versionado abaixo. Este módulo busca o feed no servidor (cache do Next
// com tag "site-content" + revalidate de 300s) e faz merge campo a campo
// sobre DEFAULT_CONTENT — que é a cópia EXATA dos textos hoje hardcoded
// no site. Qualquer falha (rede, timeout, shape inválido, campo vazio)
// cai para o default daquele campo: o site nunca quebra por causa do CMS
// e, sem feed, renderiza exatamente os textos atuais.

import { cache } from "react";

export interface SiteContent {
  version: 1;
  updatedAt: string;
  hero: { title: string; subtitle: string; ctaLabel: string };
  about: { title: string; text: string };
  services: { name: string; description: string }[];
  clinic: {
    phoneDisplay: string;
    whatsappE164: string;
    email: string;
    addressLine: string;
    addressDetail: string;
  };
  hours: { weekdays: string; saturday: string; sunday: string };
  photos: { hero: string | null; clinic: string | null; portrait: string | null };
}

// Fotos empacotadas no site (usadas quando o feed manda null).
export const BUNDLED_PHOTOS = {
  hero: "/clinic.jpeg",
  clinic: "/clinic_02.jpeg",
  portrait: "/perfil.png",
} as const;

// Cópia verbatim dos textos atuais do site (app/page.tsx + layout.tsx
// em c9bbc44). NÃO editar sem atualizar o site inteiro: isto é o
// fallback que garante paridade visual quando o feed está fora do ar.
// Quebras de linha: hero.title/subtitle e clinic.addressDetail usam
// "\n" onde o JSX atual usa <br/>; about.text separa parágrafos com
// "\n\n" (o JSX atual usa um <p> por parágrafo).
export const DEFAULT_CONTENT: SiteContent = {
  version: 1,
  updatedAt: "",
  hero: {
    title: "Cuidado individualizado.\nResultados naturais.",
    subtitle:
      "Cirurgião-Dentista | Especialista em Ortodontia\nOdontologia com propósito",
    ctaLabel: "Agendar consulta",
  },
  about: {
    title: "Uma odontologia próxima, cuidadosa e baseada em conhecimento",
    text: [
      "Desde 2014, o Dr. Marcelo Gonçalves atua na odontologia unindo experiência clínica, atualização constante e uma abordagem individualizada.",
      "Especialista em Ortodontia e graduado pela Universidade de São Paulo (USP), construiu sua trajetória profissional com formação em diferentes áreas da odontologia e experiência na integração entre ortodontia, estética e reabilitação oral.",
      "Em seu consultório, cada tratamento começa pela escuta. O objetivo é compreender as necessidades e expectativas de cada paciente para, então, construir um plano de tratamento claro, individualizado e baseado em evidências científicas.",
      "A atuação em conjunto com profissionais de diferentes especialidades permite oferecer uma abordagem integrada, especialmente nos casos que exigem mais de uma área da odontologia.",
    ].join("\n\n"),
  },
  services: [
    {
      name: "Clínica Geral",
      description:
        "Cuidados preventivos e tratamentos para manter sua saúde bucal em dia. Consultas, avaliações e acompanhamento individualizado. Prevenir continua sendo a melhor forma de cuidar.",
    },
    {
      name: "Dentística",
      description:
        "Restaurações, clareamento e procedimentos estéticos planejados para valorizar o sorriso de forma natural, respeitando as características do rosto, a personalidade e os objetivos de cada paciente.",
    },
    {
      name: "Ortodontia",
      description:
        "Tratamentos com aparelhos fixos e alinhadores transparentes para crianças, adolescentes e adultos. Cada caso é avaliado individualmente para definir o planejamento mais adequado.",
    },
    {
      name: "Endodontia",
      description:
        "Tratamento de canal realizado com planejamento e atenção aos detalhes, buscando preservar o dente e devolver conforto e função.",
    },
    {
      name: "Cirurgia",
      description:
        "Procedimentos cirúrgicos realizados com planejamento, segurança e acompanhamento individualizado.",
    },
    {
      name: "Prótese",
      description:
        "Reabilitação de dentes comprometidos ou ausentes, buscando recuperar função, conforto e estética.",
    },
    {
      name: "Implantodontia",
      description:
        "Implantes e reabilitações sobre implantes para substituir dentes perdidos e devolver função e harmonia ao sorriso.",
    },
  ],
  clinic: {
    phoneDisplay: "+55 11 96991-8002",
    whatsappE164: "5511969918002",
    email: "marcelogoncalvesodontologia@gmail.com",
    addressLine: "R. Benedito Fernandes, 545 · Sala 406",
    addressDetail: "Santo Amaro · São Paulo, SP\n04746-110 · Brasil",
  },
  hours: {
    weekdays: "Segunda a sexta · 09h–18h",
    saturday: "Sábado · 09h–13h",
    // O site atual não exibe linha de domingo; vazio = não renderiza.
    // Se o CMS preencher, a linha aparece no bloco de horários.
    sunday: "",
  },
  photos: { hero: null, clinic: null, portrait: null },
};

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

// String do feed só vence se for não-vazia (após trim). O valor usado é o
// original (sem trim) para não alterar espaçamentos intencionais.
function pick(feedVal: unknown, fallback: string): string {
  return typeof feedVal === "string" && feedVal.trim().length > 0
    ? feedVal
    : fallback;
}

function pickPhoto(feedVal: unknown): string | null {
  return typeof feedVal === "string" && feedVal.trim().length > 0
    ? feedVal
    : null;
}

function pickServices(feedVal: unknown): SiteContent["services"] {
  if (!Array.isArray(feedVal)) return DEFAULT_CONTENT.services;
  const items = feedVal.filter(
    (s): s is { name: string; description: string } =>
      isRecord(s) &&
      typeof s.name === "string" &&
      s.name.trim().length > 0 &&
      typeof s.description === "string" &&
      s.description.trim().length > 0,
  );
  // Lista do feed só substitui se tiver ao menos um item válido.
  return items.length > 0 ? items : DEFAULT_CONTENT.services;
}

/**
 * Merge puro feed → conteúdo resolvido. Qualquer shape inválido,
 * parcial ou vazio resulta nos defaults campo a campo. Exportado para
 * testes; getSiteContent é o wrapper com fetch.
 */
export function resolveContent(feed: unknown): SiteContent {
  if (!isRecord(feed)) return DEFAULT_CONTENT;
  const d = DEFAULT_CONTENT;
  const hero = isRecord(feed.hero) ? feed.hero : {};
  const about = isRecord(feed.about) ? feed.about : {};
  const clinic = isRecord(feed.clinic) ? feed.clinic : {};
  const hours = isRecord(feed.hours) ? feed.hours : {};
  const photos = isRecord(feed.photos) ? feed.photos : {};
  return {
    version: 1,
    updatedAt: typeof feed.updatedAt === "string" ? feed.updatedAt : "",
    hero: {
      title: pick(hero.title, d.hero.title),
      subtitle: pick(hero.subtitle, d.hero.subtitle),
      ctaLabel: pick(hero.ctaLabel, d.hero.ctaLabel),
    },
    about: {
      title: pick(about.title, d.about.title),
      text: pick(about.text, d.about.text),
    },
    services: pickServices(feed.services),
    clinic: {
      phoneDisplay: pick(clinic.phoneDisplay, d.clinic.phoneDisplay),
      whatsappE164: pick(clinic.whatsappE164, d.clinic.whatsappE164),
      email: pick(clinic.email, d.clinic.email),
      addressLine: pick(clinic.addressLine, d.clinic.addressLine),
      addressDetail: pick(clinic.addressDetail, d.clinic.addressDetail),
    },
    hours: {
      weekdays: pick(hours.weekdays, d.hours.weekdays),
      saturday: pick(hours.saturday, d.hours.saturday),
      // Domingo: default é "" (não exibe). Feed pode preencher p/ exibir
      // ou mandar "" p/ continuar sem exibir.
      sunday: typeof hours.sunday === "string" ? hours.sunday : d.hours.sunday,
    },
    photos: {
      hero: pickPhoto(photos.hero),
      clinic: pickPhoto(photos.clinic),
      portrait: pickPhoto(photos.portrait),
    },
  };
}

/**
 * Conteúdo resolvido do site. Server-side, com cache do Next
 * (tag "site-content", revalidate 300s) e dedupe por request via
 * React cache(). Sem CRM_CONTENT_URL ou com qualquer erro → defaults.
 */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  const base = (process.env.CRM_CONTENT_URL ?? "").trim().replace(/\/+$/, "");
  if (!base) return DEFAULT_CONTENT;
  try {
    const res = await fetch(`${base}/api/site-content`, {
      next: { revalidate: 300, tags: ["site-content"] },
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return DEFAULT_CONTENT;
    return resolveContent(await res.json());
  } catch {
    return DEFAULT_CONTENT;
  }
});

// --- Helpers de derivação p/ metadata/JSON-LD (layout.tsx) ---

const upperFirst = (s: string) =>
  s.length > 0 ? s.charAt(0).toUpperCase() + s.slice(1) : s;

/** "Clínica geral, dentística, … e implantodontia" a partir dos serviços. */
export function servicesSentence(services: SiteContent["services"]): string {
  const names = services.map((s) => s.name.trim().toLowerCase());
  if (names.length === 0) return "";
  if (names.length === 1) return upperFirst(names[0]);
  const joined = `${names.slice(0, -1).join(", ")} e ${names[names.length - 1]}`;
  return upperFirst(joined);
}

/** Título do hero numa linha: "Cuidado individualizado, resultados naturais." */
export function heroTitleInline(title: string): string {
  const lines = title
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return "";
  const parts = lines.map((l, i) => {
    const noDot = l.replace(/\.+$/, "");
    return i === 0 ? noDot : noDot.toLowerCase();
  });
  return `${parts.join(", ")}.`;
}
