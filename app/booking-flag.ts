// Feature flag do agendamento online no site.
// Fail-closed: só NEXT_PUBLIC_BOOKING_ENABLED === "true" (exato) mostra a
// seção #agendar e aponta os CTAs para ela. Qualquer outro valor —
// "false", ausente, vazio, typo — oculta a seção inteira e os CTAs
// apontam para #contact (WhatsApp/telefone continuam visíveis).
// A flag controla só a visibilidade no site; o /agendar do CRM continua
// acessível por link direto.
export function resolveBooking(env: {
  NEXT_PUBLIC_BOOKING_ENABLED?: string;
  NEXT_PUBLIC_BOOKING_URL?: string;
}): { enabled: boolean; bookingUrl: string; href: string } {
  const url = (env.NEXT_PUBLIC_BOOKING_URL ?? "").trim();
  const enabled = env.NEXT_PUBLIC_BOOKING_ENABLED === "true" && url.length > 0;
  return {
    enabled,
    bookingUrl: enabled ? url : "",
    href: enabled ? "#agendar" : "#contact",
  };
}
