This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Agendamento online — feature flag

A seção de agendamento online (`#agendar`, embed do CRM) fica **oculta por
padrão** até o Dr. Marcelo aprovar. Controlada por variáveis de ambiente na
Vercel (projeto do site), fail-closed:

| Variável | Valor |
| --- | --- |
| `NEXT_PUBLIC_BOOKING_URL` | `https://marcelo-clinic-crm.vercel.app/agendar` |
| `NEXT_PUBLIC_BOOKING_ENABLED` | `false` (oculto) · `true` exato (visível) |

- Desligado/ausente/qualquer valor diferente de `true`: seção oculta, CTAs
  apontam para `#contact`, WhatsApp/telefone continuam visíveis.
- A flag controla só a visibilidade **no site**; o `/agendar` do CRM segue
  acessível por link direto.

### Ligar (quando o Marcelo aprovar)

1. Vercel → projeto do site → Settings → Environment Variables →
   `NEXT_PUBLIC_BOOKING_ENABLED` = `true` (Production).
2. Redeploy de produção (Deployments → ⋯ → Redeploy, ou push na `main`).
   Variáveis `NEXT_PUBLIC_*` são embutidas no build — sem redeploy, nada muda.
3. Conferir marcelogoncalvesodonto.com.br: seção "Agende sua consulta"
   visível e CTAs apontando para `#agendar`.

### Desligar

Mesmo caminho com `false` + redeploy.

## Conteúdo gerenciável (CMS do CRM) — Feature 56

Textos, serviços, contato, horários e fotos do site vêm do CRM
(Feature 55): `GET {CRM_CONTENT_URL}/api/site-content` (contrato v1).
`lib/site-content.ts` busca o feed no servidor (cache com a tag
`site-content`, revalidate de 300s) e faz merge campo a campo sobre
`DEFAULT_CONTENT` — a cópia exata dos textos originais do site.

- Sem `CRM_CONTENT_URL`, com o feed fora do ar ou com campo vazio, o
  site renderiza os defaults: **nunca quebra por causa do CMS**.
- `photos` nulas usam as imagens empacotadas (`/clinic.jpeg`,
  `/clinic_02.jpeg`, `/perfil.png`).
- Convenções do contrato: `hero.title`/`hero.subtitle` e
  `clinic.addressDetail` usam `\n` para quebras de linha;
  `about.text` separa parágrafos com linha em branco; `hours.sunday`
  vazio não renderiza a linha de domingo.

### Revalidação imediata

Após salvar no CRM, ele chama `POST /api/revalidate` com o header
`x-revalidate-secret` igual à env `REVALIDATE_SECRET` (Production),
o que invalida a tag `site-content` sem esperar os 300s. Sem o header
correto: 401 (fail-closed).

| Env | Valor |
| --- | --- |
| `CRM_CONTENT_URL` | `https://marcelo-clinic-crm.vercel.app` |
| `REVALIDATE_SECRET` | o mesmo secret configurado no CRM |
