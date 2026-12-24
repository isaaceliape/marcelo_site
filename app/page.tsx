import BookingEmbed from "./BookingEmbed";
import { resolveBooking } from "./booking-flag";
import CarouselClient from "./CarouselClient";
import { CookiePreferencesButton } from "./ConsentAnalytics";
import { BUNDLED_PHOTOS, getSiteContent } from "@/lib/site-content";
import type { ReactNode } from "react";

// Texto com "\n" (convenção do feed do CMS) vira linhas com <br/>.
function multiline(text: string): ReactNode {
  const lines = text.split("\n");
  return lines.map((line, i) => (
    <span key={i}>
      {i > 0 ? <br /> : null}
      {line}
    </span>
  ));
}

// Agendamento online atrás de feature flag (fail-closed): a seção
// #agendar só aparece com NEXT_PUBLIC_BOOKING_ENABLED=true (exato) +
// NEXT_PUBLIC_BOOKING_URL definida. Desligado/ausente: seção oculta e
// CTAs apontam para #contact; WhatsApp permanece. Ver README
// ("Agendamento online — feature flag") para ligar/desligar.
const { enabled: BOOKING_ENABLED, bookingUrl: BOOKING_URL, href: BOOKING_HREF } =
  resolveBooking({
    NEXT_PUBLIC_BOOKING_ENABLED: process.env.NEXT_PUBLIC_BOOKING_ENABLED,
    NEXT_PUBLIC_BOOKING_URL: process.env.NEXT_PUBLIC_BOOKING_URL,
  });

export default async function Home() {
  const content = await getSiteContent();
  const whatsappHref = `https://wa.me/${content.clinic.whatsappE164}`;
  return (
    <>
      <header className="site-header">
        <div className="container site-header-inner">
          <a href="#hero" className="logo">
            <img src="/logo.jpg" alt="Dr. Marcelo Gonçalves" height={72} />
          </a>
          <a href={BOOKING_HREF} className="btn-primary header-cta">
            {BOOKING_ENABLED ? "Agendamento online" : "Agendar consulta"}
          </a>
        </div>
      </header>

      <main>
        <section id="hero" className="hero">
          <div className="container">
            <div className="accent-bar" />
            <p className="hero-kicker">Dr. Marcelo Gonçalves</p>
            <p className="hero-subtitle">{multiline(content.hero.subtitle)}</p>
            <h1 className="hero-title">{multiline(content.hero.title)}</h1>
            <p className="hero-lead">
              Clínica geral, dentística e ortodontia em Santo Amaro, São Paulo.
            </p>
            <p className="hero-lead">
              Um atendimento próximo, tranquilo e personalizado, com planejamento cuidadoso e integração entre diferentes especialidades da odontologia.
            </p>
            <div className="hero-actions">
              <a href={BOOKING_HREF} className="btn-primary">
                {content.hero.ctaLabel}
              </a>
              <a href="#tratamentos" className="btn-ghost">
                Conheça nossos tratamentos
              </a>
            </div>
            <div className="hero-meta">
              <span>Desde 2014</span>
              <span>Santo Amaro, São Paulo</span>
              <span className="meta-accent">CROSP 99907</span>
            </div>
          </div>
          <div className="hero-carousel" aria-label="Galeria do consultório">
            <div className="hero-slides">
              <div className="hero-slide active" aria-hidden="false">
                <img
                  src={content.photos.hero ?? BUNDLED_PHOTOS.hero}
                  alt="Consultório odontológico moderno e iluminado"
                  loading="eager"
                />
              </div>
              <div className="hero-slide" aria-hidden="true">
                <img src={content.photos.clinic ?? BUNDLED_PHOTOS.clinic} alt="Interior da clínica" loading="lazy" />
              </div>
            </div>
            <div className="hero-carousel-controls">
              <button className="hero-carousel-btn" id="hero-prev" aria-label="Anterior">
                ‹
              </button>
              <div className="hero-carousel-dots">
                <button className="hero-carousel-dot active" data-index="0" aria-label="Slide 1" />
                <button className="hero-carousel-dot" data-index="1" aria-label="Slide 2" />
              </div>
              <button className="hero-carousel-btn" id="hero-next" aria-label="Próximo">
                ›
              </button>
            </div>
          </div>
        </section>

        <section id="tratamentos" className="services">
          <div className="container">
            <div className="section-header reveal">
              <h2>Tratamentos</h2>
              <span className="section-number">01</span>
            </div>
            <div className="service-grid">
              {content.services.map((service) => (
                <article className="service reveal" key={service.name}>
                  <h3>{service.name}</h3>
                  <p>{service.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section id="sobre" className="about">
          <div className="container">
            <div className="section-header reveal">
              <h2>Sobre</h2>
              <span className="section-number">02</span>
            </div>
            <div className="about-grid">
              <div className="about-copy reveal">
                <p>
                  <strong>{content.about.title}</strong>
                </p>
                {content.about.text
                  .split(/\n\s*\n/)
                  .map((paragraph, i) => (
                    <p key={i}>{paragraph.trim()}</p>
                  ))}
              </div>
              <figure className="about-image reveal" aria-hidden="true">
                <img src={content.photos.portrait ?? BUNDLED_PHOTOS.portrait} alt="Interior de consultório odontológico moderno" loading="lazy" />
              </figure>
              <div className="about-values reveal">
                <p>
                  <strong>O que guia nosso trabalho</strong>
                </p>
                <div className="value">
                  <span className="value-number">01</span>
                  <strong>Transparência</strong>
                  <p>Explicamos o diagnóstico, as possibilidades de tratamento e os custos de maneira clara, para que você possa tomar suas decisões com segurança.</p>
                </div>
                <div className="value">
                  <span className="value-number">02</span>
                  <strong>Precisão</strong>
                  <p>Planejamento cuidadoso, atenção aos detalhes e utilização de técnicas fundamentadas em conhecimento científico.</p>
                </div>
                <div className="value">
                  <span className="value-number">03</span>
                  <strong>Conforto</strong>
                  <p>Um atendimento tranquilo, próximo e respeitoso, com tempo para ouvir, explicar e esclarecer suas dúvidas.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="formacao" className="credentials">
          <div className="container">
            <div className="section-header reveal">
              <h2>Formação</h2>
              <span className="section-number">03</span>
            </div>
            <div className="cred-grid">
              <article className="cred reveal">
                <h3>Graduação em Odontologia</h3>
                <p className="cred-school">Universidade de São Paulo (USP)</p>
                <p className="cred-year">2010</p>
                <p className="cred-desc">Formação acadêmica com base em clínica odontológica, saúde bucal, prevenção e reabilitação.</p>
              </article>
              <article className="cred reveal">
                <h3>Formação em Cirurgia e Prótese sobre Implantes</h3>
                <p className="cred-school">FUNDECTO</p>
                <p className="cred-year">2011</p>
                <p className="cred-desc">Extensão universitária com ênfase em procedimentos cirúrgicos e reabilitação protética sobre implantes.</p>
              </article>
              <article className="cred reveal">
                <h3>Especialização em Ortodontia</h3>
                <p className="cred-school">Faculdade do Centro Oeste Paulista (FACOP)</p>
                <p className="cred-year">2021</p>
                <p className="cred-desc">Especialização em Ortodontia, com aprofundamento em mecânicas ortodônticas, utilização de mini-implantes e integração com a cirurgia ortognática.</p>
              </article>
              <article className="cred reveal">
                <h3>Imersão em Mini-Implantes</h3>
                <p className="cred-school">CEAO ACIEPE</p>
                <p className="cred-year">2022</p>
                <p className="cred-desc">Aprofundamento em técnicas de ancoragem esquelética e utilização de mini-implantes em tratamentos ortodônticos.</p>
              </article>
              <article className="cred reveal">
                <h3>Preparo Ortodôntico para Cirurgia Ortognática</h3>
                <p className="cred-school">Suzuki Ortodontia</p>
                <p className="cred-year">2022</p>
                <p className="cred-desc">Aprimoramento do planejamento e da condução ortodôntica de pacientes com indicação de cirurgia ortognática.</p>
              </article>
              <article className="cred reveal">
                <h3>Clínica de Alinhadores Estéticos</h3>
                <p className="cred-school">Suzuki Ortodontia</p>
                <p className="cred-year">Desde 2021</p>
                <p className="cred-desc">Atuação como professor assistente na clínica de alinhadores estéticos, acompanhando o planejamento e a condução de tratamentos ortodônticos com alinhadores.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="dados" className="about-facts">
          <div className="container">
            <div className="fact-grid">
              <div className="fact reveal">
                <span className="fact-number" data-experience-start="2010">14+</span>
                <span className="fact-label">Anos de experiência</span>
              </div>
              <div className="fact reveal">
                <span className="fact-number">2010</span>
                <span className="fact-label">Formado em Odontologia, USP</span>
              </div>
              <div className="fact reveal">
                <span className="fact-number">1.2k+</span>
                <span className="fact-label">Pacientes atendidos</span>
              </div>
              <div className="fact reveal">
                <span className="fact-number">CROSP</span>
                <span className="fact-label">Registro 99907</span>
              </div>
            </div>
          </div>
        </section>

        {BOOKING_URL ? (
          <section id="agendar" className="booking">
            <div className="container">
              <div className="section-header reveal">
                <h2>Agende sua consulta</h2>
                <span className="section-number">04</span>
              </div>
              <p className="contact-lead">
                Escolha o tipo de consulta e o melhor horário — avaliação, retorno ou limpeza,
                com confirmação imediata por e-mail.
              </p>
              <BookingEmbed bookingUrl={BOOKING_URL} />
            </div>
          </section>
        ) : null}

        <section id="contact" className="contact">
          <div className="container">
            <div className="section-header reveal">
              <h2>Contato</h2>
              <span className="section-number">{BOOKING_URL ? "05" : "04"}</span>
            </div>
            <div className="contact-grid">
              <div className="contact-info reveal">
                <p className="contact-lead">
                  Será um prazer receber você
                </p>
                <p className="contact-lead">
                  Todos são bem-vindos. Entre em contato para tirar suas dúvidas ou agendar uma consulta.
                </p>
                <div className="contact-block">
                  <span className="contact-label">Telefone / WhatsApp</span>
                  <a href={`tel:+${content.clinic.whatsappE164}`}>{content.clinic.phoneDisplay}</a>
                </div>
                <div className="contact-block">
                  <span className="contact-block-label">Registro</span>
                  <span>CROSP 99907</span>
                </div>
                <div className="contact-block">
                  <span className="contact-label">E-mail</span>
                  <a href={`mailto:${content.clinic.email}`}>{content.clinic.email}</a>
                </div>
                <div className="contact-block">
                  <span className="contact-label">Endereço</span>
                  <address>
                    {content.clinic.addressLine}
                    <br />
                    {multiline(content.clinic.addressDetail)}
                  </address>
                </div>
                <div className="contact-block">
                  <span className="contact-label">Horários</span>
                  <p>
                    {content.hours.weekdays}
                    <br />
                    {content.hours.saturday}
                    {content.hours.sunday.trim() ? (
                      <>
                        <br />
                        {content.hours.sunday}
                      </>
                    ) : null}
                  </p>
                </div>
                <div className="contact-block">
                  <span className="contact-label">WhatsApp</span>
                  <a href={whatsappHref} target="_blank" rel="noopener noreferrer">
                    Enviar mensagem
                  </a>
                </div>
                <div className="contact-block">
                  <span className="contact-label">Instagram</span>
                  <a href="https://www.instagram.com/marcelogoncalvesodontologia/" target="_blank" rel="noopener noreferrer">
                    @marcelogoncalvesodontologia
                  </a>
                </div>
              </div>
              <form className="contact-form reveal" id="contact-form">
                <label>
                  <span>Nome completo</span>
                  <input type="text" name="name" autoComplete="name" maxLength={100} required />
                </label>
                <label>
                  <span>E-mail</span>
                  <input type="email" name="email" autoComplete="email" maxLength={254} required />
                </label>
                <label>
                  <span>Telefone</span>
                  <input type="tel" name="phone" autoComplete="tel" maxLength={30} />
                </label>
                <label>
                  <span>Mensagem</span>
                  <textarea name="message" rows={4} maxLength={5000} required />
                </label>
                {/* Honeypot anti-spam: hidden from humans, bots fill it and are silently dropped */}
                <div style={{ display: "none" }} aria-hidden="true">
                  <label>
                    <span>Website</span>
                    <input type="text" name="website" tabIndex={-1} autoComplete="off" />
                  </label>
                </div>
                <input type="hidden" name="formStartedAt" defaultValue="" />
                <button className="btn-primary" type="submit" id="contact-submit">
                  Enviar mensagem
                </button>
                <p className="form-status" id="form-status" aria-live="polite" />
              </form>
            </div>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="container site-footer-inner">
          <span>© <span id="year" /> Dr. Marcelo Gonçalves</span>
          <span style={{ display: "inline-flex", gap: 24, alignItems: "baseline" }}>
            <a href="/privacidade">Privacidade</a>
            <CookiePreferencesButton />
          </span>
          <span>Odontologia com propósito.</span>
        </div>
      </footer>

      <a
        href={whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        className="whatsapp-float"
        aria-label="Fale pelo WhatsApp"
      >
        {/* WhatsApp glyph: Simple Icons (CC0), viewBox 0 0 24 24 */}
        <svg viewBox="0 0 24 24" fill="currentColor" width="32" height="32" aria-hidden="true">
          <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
        </svg>
      </a>

      <CarouselClient />
    </>
  );
}
