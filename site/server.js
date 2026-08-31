const express = require("express");
const fs = require("fs");
const path = require("path");

const catalog = require("./catalog.json");

const app = express();
const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC_DIR = path.join(ROOT, "public");
const INDEX_HTML = path.join(PUBLIC_DIR, "index.html");
const SYSTEM_PROMPT_PATH = path.join(ROOT, "kb", "clone-system-prompt.md");

function getApiKey() {
  return process.env.CHAT_API_KEY || process.env.OPENAI_API_KEY || "";
}

function loadSystemPrompt() {
  try {
    return fs.readFileSync(SYSTEM_PROMPT_PATH, "utf8").trim();
  } catch {
    return "Você é o clone conversacional de Rodrigo Terron. Responda em português do Brasil.";
  }
}

function catalogContext() {
  const lines = [];
  for (const group of catalog.groups || []) {
    lines.push(`Grupo: ${group.label || group.title || group.id}`);
    for (const item of group.items || []) {
      const id = item.yt || item.id || "";
      const extra = item.note || item.summary || "";
      lines.push(`- [${id}] ${item.title || item.show}${extra ? ` — ${extra}` : ""}`);
    }
  }
  return lines.join("\n");
}

app.use(express.json({ limit: "1mb" }));
app.use(express.static(PUBLIC_DIR));

app.get(["/", "/clone", "/conversas"], (_req, res) => {
  res.sendFile(INDEX_HTML);
});

app.get("/health", (_req, res) => {
  res.json({ ok: true, awaitingKey: !getApiKey() });
});

app.get("/api/status", (_req, res) => {
  res.json({
    awaitingKey: !getApiKey(),
    memory: "filling",
    lockedAt: catalog.lockedAt,
  });
});

app.get("/api/catalog", (_req, res) => {
  res.json(catalog);
});

app.get("/api/transcript/:yt", (req, res) => {
  const item = (catalog.groups || [])
    .flatMap((g) => g.items || [])
    .find((i) => i.yt === req.params.yt);
  if (!item || !item.hasTranscript) {
    return res.status(404).type("text/plain").send("transcrição ainda não está neste ambiente");
  }
  res
    .type("text/plain")
    .send(item.note || item.title || "Transcrição completa disponível no acervo locked.");
});

app.post("/api/chat", async (req, res) => {
  const key = getApiKey();
  const body = req.body || {};
  const incoming = Array.isArray(body.messages) ? body.messages : [];
  const single =
    typeof body.message === "string" && body.message.trim()
      ? { role: "user", content: body.message.trim() }
      : null;

  const history = incoming
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-16);

  if (single) history.push(single);

  if (!history.length) {
    return res.status(400).json({ error: "Mensagem vazia." });
  }

  if (!key) {
    return res.status(200).json({
      awaitingKey: true,
      reply:
        "O clone está no ar, mas ainda sem chave de API (CHAT_API_KEY ou OPENAI_API_KEY). Posso listar o catálogo; para conversar de verdade, configure a chave.",
    });
  }

  const system = [
    loadSystemPrompt(),
    "",
    `Catálogo (lockedAt ${catalog.lockedAt}):`,
    catalogContext(),
  ].join("\n");

  const model = process.env.CHAT_MODEL || "gpt-4o-mini";
  const base = (process.env.CHAT_API_BASE || "https://api.openai.com/v1").replace(/\/$/, "");

  try {
    const upstream = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: 0.6,
        messages: [{ role: "system", content: system }, ...history],
      }),
    });

    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      const detail = data.error?.message || `HTTP ${upstream.status}`;
      return res.status(502).json({ error: `Falha no modelo: ${detail}` });
    }

    const reply = data.choices?.[0]?.message?.content?.trim() || "Sem resposta do modelo.";
    return res.json({ reply });
  } catch (err) {
    return res.status(502).json({ error: err.message || "Falha ao falar com o modelo." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`rt-clone-site listening on 0.0.0.0:${PORT}`);
});
