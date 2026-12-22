"use client";

// Widget de agendamento online do CRM, embutido via iframe.
// A altura se ajusta por postMessage ("marcelo-booking-height").
// Só renderiza com a feature flag ligada (booking-flag.ts) — desligada,
// variável, o site continua exatamente como antes (CTAs → contato).
import { useEffect, useRef, useState } from "react";

export default function BookingEmbed({ bookingUrl }: { bookingUrl: string }) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(760);

  useEffect(() => {
    const origin = new URL(bookingUrl).origin;
    function onMessage(event: MessageEvent) {
      if (event.origin !== origin) return;
      const data = event.data as { type?: string; height?: number } | null;
      if (data?.type === "marcelo-booking-height" && typeof data.height === "number") {
        setHeight(Math.min(1600, Math.max(480, Math.ceil(data.height) + 24)));
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [bookingUrl]);

  return (
    <iframe
      ref={iframeRef}
      src={`${bookingUrl.replace(/\/+$/, "")}?embed=1`}
      title="Agendar consulta — Dr. Marcelo Gonçalves"
      loading="lazy"
      style={{ width: "100%", border: 0, height, display: "block" }}
    />
  );
}
