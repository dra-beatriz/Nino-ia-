// Cérebro da NINO. A chave fica só no servidor (variável GEMINI_API_KEY).
const MODEL = "gemini-3.8-flash";

module.exports = async function handler(req, res) {
  if (req.method !== "POST") return res.status(405).json({ error: "Use POST" });

  const key = process.env.GEMINI_API_KEY;
  if (!key) return res.status(500).json({ error: "Falta a GEMINI_API_KEY" });

  const message = typeof req.body?.message === "string" ? req.body.message.trim() : "";
  if (!message || message.length > 2000) return res.status(400).json({ error: "Mensagem inválida" });

  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: "Você é a NINO, assistente do projeto NINO 4V1. Responda em português, de forma simpática e curta." }] },
        contents: [{ role: "user", parts: [{ text: message }] }],        generationConfig: { thinkingConfig: { thinkingLevel: "low" } },
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      console.error("Gemini", r.status, data.error?.message);
      return res.status(502).json({ error: "A IA não respondeu" });
    }
    const reply = (data.candidates?.[0]?.content?.parts || [])
      .filter((p) => !p.thought)
      .map((p) => p.text || "")
      .join("");
    return res.status(200).json({ reply: reply || "Não consegui responder essa. Tente de outro jeito." });
  } catch (e) {
    console.error(e);
    return res.status(502).json({ error: "A IA não respondeu" });
  }
};
