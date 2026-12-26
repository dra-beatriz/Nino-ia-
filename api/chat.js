// Cérebro da NINO. A chave fica só no servidor (variável GEMINI_API_KEY).
// Se um modelo estiver lotado, tenta o próximo.
const MODELS = ["gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.8-flash"];

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "Falta a GEMINI_API_KEY" });

  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message || message.length > 2000) return res.status(400).json({ error: "Mensagem inválida" });

  const body = JSON.stringify({
    system_instruction: { parts: [{ text: "Você é a NINO, assistente do projeto NINO 4V1. Responda em português, de forma simpática e curta." }] },
    contents: [{ role: "user", parts: [{ text: message }] }],
    generationConfig: { thinkingConfig: { thinkingLevel: "low" } },
  });

  for (const model of MODELS) {
    try {
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body,
        signal: AbortSignal.timeout(8000),
      });
      const data = await r.json();
      if (!r.ok) {
        console.error("Gemini", model, r.status, data.error?.message);
        continue;
      }
      const reply = (data.candidates?.[0]?.content?.parts || [])
        .filter((p) => !p.thought)
        .map((p) => p.text || "")
        .join("");
      return res.status(200).json({ reply: reply || "Não consegui responder essa. Tente de outro jeito." });
    } catch (e) {
      console.error("Gemini", model, e.message);
    }
  }
  return res.status(200).json({ reply: "Estou com muita gente agora. Tente de novo em um minutinho. 💚" });
};
