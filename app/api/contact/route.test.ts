import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const sendMock = vi.hoisted(() => vi.fn());

vi.mock("resend", () => ({
  Resend: class {
    emails = { send: sendMock };
  },
}));

process.env.RESEND_API_KEY = "test-key-not-a-real-secret";

const ORIGIN = "https://www.marcelogoncalvesodonto.com.br";
const ENDPOINT = `${ORIGIN}/api/contact`;

let POST: (request: Request) => Promise<Response>;

beforeAll(async () => {
  ({ POST } = await import("./route"));
});

beforeEach(() => {
  sendMock.mockReset();
  sendMock.mockResolvedValue({ data: { id: "email-id" }, error: null });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

function validPayload(overrides: Record<string, unknown> = {}) {
  return {
    name: "Maria Silva",
    email: "maria@exemplo.com",
    phone: "+55 11 99999-0000",
    message: "Gostaria de agendar uma avaliação.",
    website: "",
    formStartedAt: Date.now() - 5_000,
    ...overrides,
  };
}

function makeRequest(
  body: unknown,
  headers: Record<string, string> = {}
): Request {
  return new Request(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: ORIGIN, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("POST /api/contact", () => {
  it("sends once and returns success on the happy path", async () => {
    const response = await POST(makeRequest(validPayload({ message: "happy path 1" })));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(sendMock).toHaveBeenCalledTimes(1);
    expect(sendMock.mock.calls[0][0]).toMatchObject({ replyTo: "maria@exemplo.com" });
  });

  it("escapes HTML in fields before building the e-mail body", async () => {
    const response = await POST(
      makeRequest(
        validPayload({
          name: "Maria <b>Silva</b>",
          message: "<script>alert(1)</script> oi",
        })
      )
    );

    expect(response.status).toBe(200);
    const html = sendMock.mock.calls[0][0].html as string;
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("Maria &lt;b&gt;Silva&lt;/b&gt;");
  });

  it("rejects CR/LF in the e-mail (header injection)", async () => {
    const response = await POST(
      makeRequest(validPayload({ email: "maria@exemplo.com\r\nBcc: x@y.z" }))
    );

    expect(response.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects CR/LF in the name (subject injection)", async () => {
    const response = await POST(
      makeRequest(validPayload({ name: "Maria\r\nSubject: spam" }))
    );

    expect(response.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects an invalid e-mail format", async () => {
    const response = await POST(makeRequest(validPayload({ email: "not-an-email" })));

    expect(response.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects missing required fields", async () => {
    const response = await POST(makeRequest({ formStartedAt: Date.now() - 5_000 }));

    expect(response.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects non-string fields instead of coercing them", async () => {
    const response = await POST(makeRequest(validPayload({ name: { first: "Maria" } })));

    expect(response.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects oversized fields", async () => {
    const longName = await POST(makeRequest(validPayload({ name: "a".repeat(101) })));
    expect(longName.status).toBe(400);

    const longMessage = await POST(
      makeRequest(validPayload({ message: "a".repeat(5001) }))
    );
    expect(longMessage.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("returns 400 (not 500) for malformed JSON", async () => {
    const response = await POST(makeRequest("{not json"));

    expect(response.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("returns 400 for non-object JSON bodies", async () => {
    for (const body of ["null", "[1,2,3]", "\"texto\""]) {
      const response = await POST(makeRequest(body));
      expect(response.status).toBe(400);
    }
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects non-JSON content types", async () => {
    const response = await POST(
      makeRequest(JSON.stringify(validPayload()), { "Content-Type": "text/plain" })
    );

    expect(response.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects cross-origin posts", async () => {
    const response = await POST(
      makeRequest(validPayload(), { Origin: "https://evil.example.com" })
    );

    expect(response.status).toBe(403);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects posts with no Origin or Referer", async () => {
    const request = new Request(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(validPayload()),
    });

    const response = await POST(request);

    expect(response.status).toBe(403);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("answers honeypot submissions with silent success and sends nothing", async () => {
    const response = await POST(
      makeRequest(validPayload({ website: "http://spam.example.com" }))
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({ success: true });
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("rejects implausibly fast submissions (time-trap)", async () => {
    const response = await POST(makeRequest(validPayload({ formStartedAt: Date.now() })));

    expect(response.status).toBe(400);
    expect(sendMock).not.toHaveBeenCalled();
  });

  it("deduplicates identical payloads inside the window", async () => {
    const payload = validPayload({ message: "dedupe me" });

    const first = await POST(makeRequest(payload));
    const second = await POST(makeRequest(payload));

    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(sendMock).toHaveBeenCalledTimes(1);
  });

  it("returns a generic 500 on provider error and logs no payload data", async () => {
    sendMock.mockResolvedValue({
      data: null,
      error: { name: "validation_error", message: "provider detail", statusCode: 422 },
    });

    const response = await POST(makeRequest(validPayload({ message: "provider error case" })));

    expect(response.status).toBe(500);
    const body = await response.json();
    expect(body.error).toBe("Erro ao enviar. Tente novamente.");
    expect(JSON.stringify(body)).not.toContain("provider detail");

    const logged = JSON.stringify((console.error as ReturnType<typeof vi.fn>).mock.calls);
    expect(logged).not.toContain("maria@exemplo.com");
    expect(logged).not.toContain("provider error case");
    expect(logged).toContain("validation_error");
  });
});
