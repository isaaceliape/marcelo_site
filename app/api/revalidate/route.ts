// Revalidação sob demanda do conteúdo do CMS (Feature 56).
// O CRM chama este endpoint após salvar o conteúdo do site, com o
// header x-revalidate-secret igual a REVALIDATE_SECRET. Fail-closed:
// sem secret configurado ou divergente → 401 e nada é revalidado.
import { revalidateTag } from "next/cache";

export async function POST(req: Request) {
  const expected = (process.env.REVALIDATE_SECRET ?? "").trim();
  const provided = req.headers.get("x-revalidate-secret") ?? "";
  if (!expected || provided !== expected) {
    return new Response("Unauthorized", { status: 401 });
  }
  revalidateTag("site-content", "max");
  return Response.json({ revalidated: true });
}
