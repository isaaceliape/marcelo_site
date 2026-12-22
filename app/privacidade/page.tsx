import type { Metadata } from "next";
import Link from "next/link";
import { CookiePreferencesButton } from "../ConsentAnalytics";
import styles from "./page.module.css";

export const metadata: Metadata = {
  title: "Política de Privacidade e Cookies. Dr. Marcelo Gonçalves",
  description:
    "Como o site do Dr. Marcelo Gonçalves usa seus dados: formulário de contato, cookies do Google Analytics apenas com seu consentimento e seus direitos pela LGPD.",
  alternates: {
    canonical: "/privacidade",
  },
};

export default function PrivacidadePage() {
  return (
    <>
      <main className={styles.main}>
        <div className="container">
          <p className={styles.eyebrow}>Marcelo Gonçalves Odontologia</p>
          <h1 className={styles.title}>Política de Privacidade e Cookies</h1>

          <section className={styles.section}>
            <h2>Quem somos</h2>
            <p>
              Este site é mantido pelo Dr. Marcelo Gonçalves (CROSP 99907), R.
              Benedito Fernandes, 545, Sala 406, Santo Amaro, São Paulo/SP, CEP
              04746-110. Contato:{" "}
              <a href="mailto:marcelogoncalvesodontologia@gmail.com">
                marcelogoncalvesodontologia@gmail.com
              </a>{" "}
              · <a href="tel:+5511969918002">+55 11 96991-8002</a>.
            </p>
          </section>

          <section className={styles.section}>
            <h2>Formulário de contato</h2>
            <p>
              Ao enviar o formulário, os dados que você preencher são usados
              apenas para responder à sua mensagem e, se for o caso, agendar
              uma consulta. O envio é processado pelo serviço Resend. Não
              vendemos nem compartilhamos esses dados para fins de marketing.
            </p>
          </section>

          <section className={styles.section}>
            <h2>Cookies e Google Analytics</h2>
            <p>
              Usamos o Google Analytics (GA4) para entender, de forma
              agregada, quantas pessoas visitam o site e quais páginas
              acessam. Esses cookies (<code>_ga</code> e{" "}
              <code>_ga_PXXJE5KEG8</code>) só são criados depois que você
              clica em &ldquo;Aceitar&rdquo; no aviso de cookies; se clicar em
              &ldquo;Recusar&rdquo;, nenhum dado é enviado ao Google. O
              endereço IP é anonimizado e os dados de eventos são mantidos
              por até 14 meses. Você pode mudar sua escolha a qualquer
              momento pelo link &ldquo;Preferências de cookies&rdquo; no
              rodapé do site.
            </p>
          </section>

          <section className={styles.section}>
            <h2>Seus direitos (LGPD)</h2>
            <p>
              Você pode pedir confirmação, acesso, correção ou exclusão dos
              seus dados pessoais, e revogar consentimentos, pelo e-mail{" "}
              <a href="mailto:marcelogoncalvesodontologia@gmail.com">
                marcelogoncalvesodontologia@gmail.com
              </a>
              .
            </p>
          </section>

          <p className={styles.back}>
            <Link href="/">← Voltar para a página inicial</Link>
          </p>
        </div>
      </main>

      <footer className="site-footer">
        <div className="container site-footer-inner">
          <span>© Dr. Marcelo Gonçalves</span>
          <span className={styles.footerLinks}>
            <Link href="/privacidade">Privacidade</Link>
            <CookiePreferencesButton />
          </span>
        </div>
      </footer>
    </>
  );
}
