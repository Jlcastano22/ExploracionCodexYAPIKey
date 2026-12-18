import "dotenv/config";
import express from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { campaignRequestSchema, generateCampaign, generateVisuals, visualsRequestSchema } from "./campaign.js";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT) || 8787;
const host = process.env.HOST || (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");
const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, "..");

app.disable("x-powered-by");
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(express.json({ limit: "1mb" }));

app.get("/api/health", (_request, response) => {
  response.set("Cache-Control", "no-store").json({
    ok: true,
    configured: Boolean(process.env.OPENAI_API_KEY),
  });
});

const generationLimit = rateLimit({
  windowMs: 60_000,
  limit: 8,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "A few too many generations. Please wait a minute and try again." },
});

app.post("/api/campaigns/generate", generationLimit, async (request, response, next) => {
  const parsed = campaignRequestSchema.safeParse(request.body);
  if (!parsed.success) {
    return response.status(400).json({
      error: parsed.error.issues[0]?.message || "Check the campaign details and try again.",
    });
  }

  try {
    const campaign = await generateCampaign(parsed.data, request.get("x-safety-identifier"));
    response.set("Cache-Control", "no-store").json(campaign);
  } catch (error) {
    next(error);
  }
});

app.post("/api/campaigns/visuals", generationLimit, async (request, response, next) => {
  const parsed = visualsRequestSchema.safeParse(request.body);
  if (!parsed.success) {
    return response.status(400).json({ error: "The visual prompts were incomplete. Generate the campaign again and retry." });
  }
  try {
    const visuals = await generateVisuals(parsed.data.imagePrompts, request.get("x-safety-identifier"));
    response.set("Cache-Control", "no-store").json(visuals);
  } catch (error) {
    next(error);
  }
});

if (process.env.NODE_ENV === "production") {
  const distPath = path.join(projectRoot, "dist");
  app.use(express.static(distPath, { index: false, maxAge: "1h" }));
  app.get("*", (_request, response) => response.sendFile(path.join(distPath, "index.html")));
}

app.use((error, _request, response, _next) => {
  const status = error.status || (error.statusCode === 401 ? 401 : 500);
  if (status >= 500) console.error("Campaign generation failed:", error.message);

  let message = "Campaign generation hit a snag. Check your connection and try again.";
  if (status === 503) message = error.message;
  else if (status === 401) message = "OpenAI rejected the server API key. Check OPENAI_API_KEY in your environment.";
  else if (status === 429) message = "OpenAI rate limits are in effect. Wait a moment and try again.";
  else if (status === 400) message = "The request could not be read. Check the brief fields and try again.";

  response.status(status).set("Cache-Control", "no-store").json({ error: message });
});

app.listen(port, host, () => {
  console.log(`Campaign Studio API listening on http://localhost:${port}`);
});
