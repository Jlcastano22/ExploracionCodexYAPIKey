import OpenAI from "openai";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";

const channelOptions = [
  "Instagram",
  "TikTok",
  "Email",
  "Landing page",
  "Paid social",
  "In-store",
  "LinkedIn",
  "Other",
];

export const campaignRequestSchema = z.object({
  brief: z.string().trim().min(12, "Add a little more detail to the campaign brief.").max(1600),
  audience: z.string().trim().min(3, "Describe who the campaign is for.").max(600),
  productDetails: z.string().trim().min(3, "Add a few product details.").max(900),
  tone: z.string().trim().min(2).max(100),
  channels: z.array(z.enum(channelOptions)).min(1, "Choose at least one channel.").max(8),
  brandVoice: z.string().trim().max(600).optional().default(""),
});

const generatedCampaignSchema = z.object({
  concept: z.object({
    headline: z.string(),
    summary: z.string(),
    audienceInsight: z.string(),
    keyMessage: z.string(),
  }).strict(),
  variants: z.array(z.object({
    label: z.string(),
    channel: z.string(),
    headline: z.string(),
    body: z.string(),
    cta: z.string(),
  }).strict()).length(3),
  checklist: z.array(z.object({
    task: z.string(),
    timing: z.string(),
    owner: z.string(),
  }).strict()).min(5).max(7),
  imagePrompts: z.array(z.object({
    title: z.string(),
    prompt: z.string(),
  }).strict()).length(3),
}).strict();

const imagePromptSchema = z.object({ title: z.string().trim().min(1).max(120), prompt: z.string().trim().min(1).max(1600) }).strict();

export const visualsRequestSchema = z.object({
  imagePrompts: z.array(imagePromptSchema).length(3),
});

const campaignJsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["concept", "variants", "checklist", "imagePrompts"],
  properties: {
    concept: {
      type: "object",
      additionalProperties: false,
      required: ["headline", "summary", "audienceInsight", "keyMessage"],
      properties: {
        headline: { type: "string" },
        summary: { type: "string" },
        audienceInsight: { type: "string" },
        keyMessage: { type: "string" },
      },
    },
    variants: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["label", "channel", "headline", "body", "cta"],
        properties: {
          label: { type: "string" },
          channel: { type: "string" },
          headline: { type: "string" },
          body: { type: "string" },
          cta: { type: "string" },
        },
      },
    },
    checklist: {
      type: "array",
      minItems: 5,
      maxItems: 7,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["task", "timing", "owner"],
        properties: {
          task: { type: "string" },
          timing: { type: "string" },
          owner: { type: "string" },
        },
      },
    },
    imagePrompts: {
      type: "array",
      minItems: 3,
      maxItems: 3,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["title", "prompt"],
        properties: {
          title: { type: "string" },
          prompt: { type: "string" },
        },
      },
    },
  },
};

const TEXT_MODEL = process.env.OPENAI_TEXT_MODEL || "gpt-6.3-astra";
const IMAGE_MODEL = process.env.OPENAI_IMAGE_MODEL || "gpt-image-2.6-flare";
const IMAGE_SIZE = process.env.OPENAI_IMAGE_SIZE || "1536x1024";
const IMAGE_QUALITY = process.env.OPENAI_IMAGE_QUALITY || "medium";
const GENERATED_IMAGE_COUNT = 2;
let openai;

function getClient() {
  if (!process.env.OPENAI_API_KEY) {
    const error = new Error("Add OPENAI_API_KEY to the server environment to generate a campaign.");
    error.status = 503;
    throw error;
  }
  openai ??= new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 180_000, maxRetries: 2 });
  return openai;
}

function makeSafetyIdentifier(identifier) {
  const safeId = typeof identifier === "string" && identifier.length < 160
    ? identifier
    : randomUUID();
  return createHash("sha256").update(safeId).digest("hex");
}

async function generateImage(client, prompt, index, safetyIdentifier) {
  const response = await client.responses.create({
    model: TEXT_MODEL,
    input: `Create a polished marketing campaign visual from this art direction. Render the scene as a finished, photorealistic campaign image. Do not add text, logos, watermarks, unsupported product claims, or extra branding.\n\n${prompt.prompt}`,
    tools: [{
      type: "image_generation",
      model: IMAGE_MODEL,
      size: IMAGE_SIZE,
      quality: IMAGE_QUALITY,
      output_format: "jpeg",
      background: "opaque",
      action: "generate",
    }],
    tool_choice: { type: "image_generation" },
    safety_identifier: safetyIdentifier,
    store: false,
  });

  const imageCall = response.output.find((item) => item.type === "image_generation_call");
  if (!imageCall?.result) throw new Error("The image model returned no image.");

  return {
    id: `visual-${index + 1}`,
    title: prompt.title,
    prompt: prompt.prompt,
    revisedPrompt: imageCall.revised_prompt || prompt.prompt,
    dataUrl: `data:image/jpeg;base64,${imageCall.result}`,
  };
}

export async function generateVisuals(imagePrompts, clientIdentifier) {
  const client = getClient();
  const safetyIdentifier = makeSafetyIdentifier(clientIdentifier);
  const imageResults = await Promise.allSettled(
    imagePrompts.slice(0, GENERATED_IMAGE_COUNT).map((prompt, index) =>
      generateImage(client, prompt, index, safetyIdentifier))
  );
  const images = imageResults
    .filter((result) => result.status === "fulfilled")
    .map((result) => result.value);
  const imageFailures = imageResults.filter((result) => result.status === "rejected").length;
  return {
    images,
    imageNotice: images.length === 0
      ? "The image service could not render the visuals. Your prompts are still ready to reuse."
      : imageFailures > 0
        ? "One visual could not be rendered. The remaining direction is ready."
        : null,
  };
}

export async function generateCampaign(input, clientIdentifier) {
  const client = getClient();
  const safetyIdentifier = makeSafetyIdentifier(clientIdentifier);
  const textResponse = await client.responses.create({
    model: TEXT_MODEL,
    instructions: `You are a senior campaign strategist helping a marketing team turn a brief into a useful, reviewable campaign direction. Return only the requested structured content. Keep the main concept concise and specific. Make the three copy variants distinct and suitable for the selected channels. Build a practical launch checklist with a mix of creative, channel, review, and measurement steps. Write exactly three specific image prompts that share one campaign art direction while exploring different useful compositions. Use only product claims and details explicitly provided by the user; never invent efficacy, pricing, availability, certifications, or guarantees.`,
    input: JSON.stringify({
      brief: input.brief,
      targetAudience: input.audience,
      productDetails: input.productDetails,
      tone: input.tone,
      channels: input.channels,
      brandVoice: input.brandVoice || "No additional brand voice notes provided.",
      requestedOutput: {
        concept: "A short campaign headline, 2-3 sentence summary, audience insight, and one key message.",
        variants: "Exactly three channel-aware headline, body, and CTA combinations.",
        checklist: "Five to seven actionable launch tasks, each with a relative timing and responsible role.",
        imagePrompts: "Exactly three vivid image prompts. Avoid visible text, logos, and unsupported claims.",
        brandVoice: "Use these optional brand voice notes as guardrails, not as factual product claims.",
      },
    }),
    text: {
      format: {
        type: "json_schema",
        name: "campaign_studio_output",
        strict: true,
        schema: campaignJsonSchema,
      },
    },
    safety_identifier: safetyIdentifier,
    store: false,
  });

  if (!textResponse.output_text) {
    throw new Error("The campaign response was empty. Please try again with a more detailed brief.");
  }

  const rawCampaign = JSON.parse(textResponse.output_text);
  const validation = generatedCampaignSchema.safeParse(rawCampaign);
  if (!validation.success) {
    throw new Error("The campaign response did not match the expected format. Please try again.");
  }

  const campaign = validation.data;
  const visuals = await generateVisuals(campaign.imagePrompts, clientIdentifier);

  return {
    ...campaign,
    ...visuals,
    model: TEXT_MODEL,
    imageModel: IMAGE_MODEL,
  };
}
