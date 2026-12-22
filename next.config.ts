import type { NextConfig } from "next";

/*
 * Security headers (audit 2026-12-22, F-03). CSP trade-off: Next.js emits
 * inline bootstrap scripts and the site uses inline style attributes, so
 * script-src/style-src keep 'unsafe-inline' instead of a nonce pipeline —
 * the CSP still blocks external script origins other than Google Tag
 * Manager, all framing, plugins, and non-self form posts. GA4 endpoints
 * (google-analytics.com, incl. regional subdomains) are allowed for
 * connect/img; the CRM booking origin is allowed as a frame source for
 * the (currently flag-off) booking embed.
 *
 * HSTS is intentionally NOT set here: Vercel's edge already sends
 * `Strict-Transport-Security: max-age=63072000`, and includeSubDomains
 * (F-09) stays off because the `send.` mail subdomain has no HTTPS
 * service (verified 2026-12-22).
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com",
  "font-src 'self' data:",
  "connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://www.googletagmanager.com",
  "frame-src https://marcelo-clinic-crm.vercel.app",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  turbopack: {
    root: __dirname,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
