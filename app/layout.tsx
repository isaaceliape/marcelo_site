import type { Metadata } from "next";
import ConsentAnalytics from "./ConsentAnalytics";
import localFont from "next/font/local";
import {
  getSiteContent,
  heroTitleInline,
  servicesSentence,
} from "@/lib/site-content";
import "./globals.css";

// Self-hosted latin woff2 (see app/fonts/OFL-*.txt) so production builds
// never depend on fetching Google Fonts at build time.
const display = localFont({
  src: [
    {
      path: "./fonts/cormorant-garamond-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/cormorant-garamond-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-display",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

const body = localFont({
  src: [
    {
      path: "./fonts/inter-latin-300-normal.woff2",
      weight: "300",
      style: "normal",
    },
    {
      path: "./fonts/inter-latin-400-normal.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/inter-latin-500-normal.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/inter-latin-600-normal.woff2",
      weight: "600",
      style: "normal",
    },
  ],
  variable: "--font-body",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

// Metadata derivada do conteúdo resolvido do CMS (mesmas derivações
// reproduzem, com os defaults, as descrições atuais).
export async function generateMetadata(): Promise<Metadata> {
  const content = await getSiteContent();
  const services = servicesSentence(content.services);
  const firstServices = servicesSentence(content.services.slice(0, 3));
  return {
    metadataBase: new URL("https://www.marcelogoncalvesodonto.com.br"),
    alternates: {
      canonical: "/",
    },
    title: "Dr. Marcelo Gonçalves. Odontologia em Santo Amaro, São Paulo",
    description: `${services} em Santo Amaro, São Paulo. Dr. Marcelo Gonçalves, CROSP 99907. Agende sua consulta.`,
    openGraph: {
      title: "Dr. Marcelo Gonçalves. Odontologia com propósito",
      description: `${firstServices} em Santo Amaro, São Paulo. ${heroTitleInline(content.hero.title)} CROSP 99907.`,
      url: "https://www.marcelogoncalvesodonto.com.br",
      siteName: "Dr. Marcelo Gonçalves",
      locale: "pt_BR",
      type: "website",
      images: [
        {
          url: "/og-image-v2.png",
          width: 1200,
          height: 630,
          alt: "Dr. Marcelo Gonçalves. Odontologia em Santo Amaro, SP",
        },
      ],
    },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const content = await getSiteContent();
  const schema = {
    "@context": "https://schema.org",
    "@type": "Dentist",
    name: "Dr. Marcelo Gonçalves",
    description: `${servicesSentence(content.services)} em Santo Amaro, São Paulo.`,
    url: "https://www.marcelogoncalvesodonto.com.br",
    telephone: `+${content.clinic.whatsappE164}`,
    email: content.clinic.email,
    image: "https://www.marcelogoncalvesodonto.com.br/logo.jpg",
    priceRange: "$$",
    address: {
      "@type": "PostalAddress",
      streetAddress: content.clinic.addressLine.replace(/ · /g, ", "),
      addressLocality: "Santo Amaro",
      addressRegion: "SP",
      postalCode: "04746-110",
      addressCountry: "BR",
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: -23.6542,
      longitude: -46.7093,
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
        opens: "09:00",
        closes: "18:00",
      },
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: "Saturday",
        opens: "09:00",
        closes: "13:00",
      },
    ],
    areaServed: [
      {
        "@type": "City",
        name: "São Paulo",
      },
      {
        "@type": "City",
        name: "Santo Amaro",
      },
    ],
    hasCredential: [
      {
        "@type": "EducationalOccupationalCredential",
        credentialCategory: "Graduação",
        name: "Odontologia",
        awardedBy: {
          "@type": "CollegeOrUniversity",
          name: "Universidade de São Paulo (USP)",
        },
      },
      {
        "@type": "EducationalOccupationalCredential",
        credentialCategory: "Especialização",
        name: "Ortodontia",
        awardedBy: {
          "@type": "CollegeOrUniversity",
          name: "Faculdade do Centro Oeste Paulista (FACOP)",
        },
      },
    ],
    // Convenção editorial atual: primeiro item em sentence case
    // ("Clínica geral"), demais nomes como cadastrados.
    knowsAbout: content.services.map((s, i) =>
      i === 0
        ? s.name.charAt(0).toUpperCase() + s.name.slice(1).toLowerCase()
        : s.name,
    ),
    memberOf: {
      "@type": "Organization",
      name: "CROSP",
      identifier: "99907",
    },
    sameAs: [
      "https://www.instagram.com/marcelogoncalvesodontologia/",
    ],
  };

  return (
    <html lang="pt-BR" className={`${display.variable} ${body.variable}`}>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
      </head>
      <body>
        {children}
        <ConsentAnalytics />
      </body>
    </html>
  );
}
