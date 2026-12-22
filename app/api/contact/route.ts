import { NextResponse } from "next/server";
import { Resend } from "resend";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

/*
 * Anti-abuse + validation hardening (security audit 2026-12-22, F-01/F-02/F-11/F-14).
 *
 * - Only `application/json` bodies are accepted; malformed JSON or a
 *   non-object body is a 400, never a 500.
 * - Origin/Referer must match the host serving the site. Browsers always
 *   send Origin on a POST fetch, so a missing Origin (with no Referer
 *   fallback) is rejected: the only legitimate caller is this site's own
 *   form. This blocks cross-site "simple request" form posts.
 * - Honeypot (`website`) and time-trap (`formStartedAt`): bots that fill
 *   the hidden field get a silent success with no e-mail sent; submissions
 *   arriving implausibly fast after the form rendered are rejected.
 * - Identical payloads inside a short window are deduplicated in memory
 *   (best effort per instance) and answered as success without re-sending.
 * - All validation is synchronous and runs before any Resend call.
 * - Errors are logged with name/status only — never payload fragments.
 */

const FIELD_LIMITS = { name: 100, email: 254, phone: 30, message: 5000 } as const;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_FORM_AGE_MS = 2_000;
const MAX_FORM_AGE_MS = 2 * 60 * 60 * 1000;
const DEDUPE_WINDOW_MS = 60_000;

const recentPayloads = new Map<string, number>();

function badRequest(error: string) {
  return NextResponse.json({ error }, { status: 400 });
}

function logSendFailure(error: unknown) {
  if (error && typeof error === "object") {
    const { name, statusCode } = error as { name?: unknown; statusCode?: unknown };
    console.error("contact_send_failed", {
      name: typeof name === "string" ? name : "UnknownError",
      statusCode: typeof statusCode === "number" ? statusCode : undefined,
    });
    return;
  }
  console.error("contact_send_failed", { name: "UnknownError", statusCode: undefined });
}

function isSameOrigin(request: Request): boolean {
  const expectedHost = new URL(request.url).host;
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");
  const candidate = origin ?? referer;
  if (!candidate) return false;
  try {
    return new URL(candidate).host === expectedHost;
  } catch {
    return false;
  }
}

function readStringField(body: Record<string, unknown>, field: string): string | null {
  const value = body[field];
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") return null;
  return value;
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return badRequest("Formato de envio inválido.");
  }

  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origem não permitida." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return badRequest("Corpo da requisição inválido.");
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    return badRequest("Corpo da requisição inválido.");
  }
  const record = body as Record<string, unknown>;

  // Honeypot: humans never see or fill `website`. A filled honeypot gets a
  // silent success so bots cannot tell they were filtered.
  const honeypot = readStringField(record, "website");
  if (honeypot === null) return badRequest("Dados inválidos.");
  if (honeypot.trim() !== "") {
    return NextResponse.json({ success: true });
  }

  const rawName = readStringField(record, "name");
  const rawEmail = readStringField(record, "email");
  const rawPhone = readStringField(record, "phone");
  const rawMessage = readStringField(record, "message");
  if (rawName === null || rawEmail === null || rawPhone === null || rawMessage === null) {
    return badRequest("Dados inválidos.");
  }

  // Header-injection defence: CR/LF can never appear in name or e-mail
  // (both feed Resend's replyTo/subject).
  if (/[\r\n]/.test(rawName) || /[\r\n]/.test(rawEmail)) {
    return badRequest("Dados inválidos.");
  }

  const name = rawName.trim();
  const email = rawEmail.trim();
  const phone = rawPhone.trim();
  const message = rawMessage.trim();

  if (!name || !email || !message) {
    return badRequest("Nome, e-mail e mensagem são obrigatórios.");
  }
  if (
    name.length > FIELD_LIMITS.name ||
    email.length > FIELD_LIMITS.email ||
    phone.length > FIELD_LIMITS.phone ||
    message.length > FIELD_LIMITS.message
  ) {
    return badRequest("Um ou mais campos excedem o tamanho permitido.");
  }
  if (!EMAIL_PATTERN.test(email)) {
    return badRequest("Informe um e-mail válido.");
  }

  // Time-trap: the client sends the timestamp at which the form rendered.
  const formStartedAt = record.formStartedAt;
  if (typeof formStartedAt !== "number" || !Number.isFinite(formStartedAt)) {
    return badRequest("Sessão do formulário inválida. Recarregue a página e tente novamente.");
  }
  const formAge = Date.now() - formStartedAt;
  if (formAge < MIN_FORM_AGE_MS) {
    return badRequest("Envio muito rápido. Aguarde um instante e tente novamente.");
  }
  if (formAge > MAX_FORM_AGE_MS) {
    return badRequest("Sessão do formulário expirada. Recarregue a página e tente novamente.");
  }

  // Dedupe: an identical payload inside the window is a success without a
  // second send (double-clicks, retries, replayed bot posts).
  const dedupeKey = [name, email, phone, message].join("\n").toLowerCase();
  const now = Date.now();
  const lastSeen = recentPayloads.get(dedupeKey);
  if (lastSeen !== undefined && now - lastSeen < DEDUPE_WINDOW_MS) {
    return NextResponse.json({ success: true });
  }
  recentPayloads.set(dedupeKey, now);
  if (recentPayloads.size > 500) {
    for (const [key, seenAt] of recentPayloads) {
      if (now - seenAt >= DEDUPE_WINDOW_MS) recentPayloads.delete(key);
    }
  }

  if (!resend) {
    return NextResponse.json(
      { error: "Serviço de e-mail não configurado no servidor." },
      { status: 500 }
    );
  }

  try {
    const { error: sendError } = await resend.emails.send({
      from: "Dr. Marcelo Goncalves <contato@marcelogoncalvesodonto.com.br>",
      to: ["marcelogoncalvesodontologia@gmail.com", "isaaceliape@gmail.com"],
      replyTo: email,
      subject: `Novo contato pelo site, ${name}`,
      html: `
        <div style="font-family: Inter, system-ui, sans-serif; color: #161816; line-height: 1.6;">
          <h2 style="font-family: 'Cormorant Garamond', Georgia, serif; font-weight: 600; font-size: 22px; margin: 0 0 16px;">
            Novo contato pelo site
          </h2>
          <p style="margin: 0 0 8px;"><strong>Nome:</strong> ${escapeHtml(name)}</p>
          <p style="margin: 0 0 8px;"><strong>E-mail:</strong> ${escapeHtml(email)}</p>
          ${phone ? `<p style="margin: 0 0 8px;"><strong>Telefone:</strong> ${escapeHtml(phone)}</p>` : ""}
          <p style="margin: 12px 0 0;"><strong>Mensagem:</strong></p>
          <p style="margin: 8px 0 0; white-space: pre-wrap; color: #3a3835;">${escapeHtml(message)}</p>
        </div>
      `,
    });

    if (sendError) {
      logSendFailure(sendError);
      return NextResponse.json(
        { error: "Erro ao enviar. Tente novamente." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    logSendFailure(error);
    return NextResponse.json(
      { error: "Erro ao enviar. Tente novamente." },
      { status: 500 }
    );
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}
