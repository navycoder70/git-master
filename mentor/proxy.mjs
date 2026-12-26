import { createServer } from "node:http";
const { ALLOWED_ORIGIN, LLM_API_KEY, LLM_URL, LLM_MODEL, PORT } = process.env;
if (
  !ALLOWED_ORIGIN ||
  !LLM_API_KEY ||
  !LLM_MODEL ||
  !LLM_URL?.startsWith("https://")
)
  throw Error("Configure the HTTPS provider and origin first.");
const tips =
  "init edit add commit remote pull push merge log rescue conflict".split(" ");
let reset = 0,
  count = 0;
createServer(async (req, res) => {
  const stop = (code) => {
    res.writeHead(code);
    res.end();
  };
  if (req.headers.origin !== ALLOWED_ORIGIN) return stop(403);
  res.setHeader("Access-Control-Allow-Origin", ALLOWED_ORIGIN);
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  res.setHeader("Access-Control-Allow-Methods", "POST");
  if (req.method === "OPTIONS") return stop(204);
  if (
    req.method !== "POST" ||
    req.headers["content-type"] !== "application/json"
  )
    return stop(400);
  if (Date.now() > reset) {
    reset = Date.now() + 60000;
    count = 0;
  }
  if (++count > 20) return stop(429);
  try {
    let body = "";
    for await (const chunk of req) {
      body += chunk;
      if (body.length > 256) return stop(413);
    }
    const input = JSON.parse(body);
    const { tip, language } = input;
    if (
      !tips.includes(tip) ||
      !["tr", "en"].includes(language) ||
      Object.keys(input).length !== 2
    )
      return stop(400);
    const upstream = await fetch(LLM_URL, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + LLM_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: LLM_MODEL,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'Choose a Git teaching tip. Respond only with JSON {"tip":"<choice>"}. Use the proposed tip for beginners unless reviewing history (log) is pedagogically better. Never give commands.',
          },
          { role: "user", content: JSON.stringify({ tip, language }) },
        ],
      }),
      signal: AbortSignal.timeout(9000),
    });
    const output = JSON.parse(
      (await upstream.json()).choices[0].message.content,
    );
    if (Object.keys(output).length !== 1 || ![tip, "log"].includes(output.tip))
      return stop(502);
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ tip: output.tip }));
  } catch {
    stop(502);
  }
}).listen(Number(PORT || 8787), "127.0.0.1");
