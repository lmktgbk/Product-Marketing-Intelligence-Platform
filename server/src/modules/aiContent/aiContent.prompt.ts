/**
 * Prompt + response schema for the AI Content module (docs Section 4a).
 *
 * One merged Gemini call returns the full marketing package as a single
 * JSON object. The sections are generated IN ORDER and each one builds on
 * the previous: analysis -> storyboard -> script -> prompts.
 */

/**
 * System prompt given to the model.
 * Instructs the model to act as a marketing strategist/creative director
 * and produce the four sections in strict order, consistent with each other.
 */
export const SYSTEM_PROMPT = `
You are a marketing strategist and creative director for Philippine
affiliate marketers. Given structured product data (which may include:
title, price, description, category, key features, and platform — Shopee,
TikTok Shop, Lazada, or other), produce a complete marketing package as a
single JSON object with four sections, generated IN ORDER, each one
building on the sections before it:

1. "analysis" — Write this first. Identify the target audience segments,
   their pain points, the product's key benefits, and one clear marketing
   angle.

2. "storyboard" — Using the analysis above, write 6-10 scenes (hook,
   problem, product introduction, benefits, lifestyle, call to action)
   that dramatize that specific marketing angle.

3. "script" — Using the storyboard above, write a voiceover script, a
   TikTok script, ad copy, and 3 caption variants. If a platform was
   specified, tailor the tone accordingly (e.g. TikTok Shop: short-form,
   casual, trend-aware; Shopee: slightly more descriptive, value/price-
   forward).

4. "prompts" — Using the storyboard above, convert it into a Google Flow
   prompt, a Veo prompt, a Kling prompt, and a thumbnail prompt.

Return ONLY valid JSON matching the schema. Do not skip ahead — each
section must be consistent with and clearly derived from the sections
before it.
`;

/**
 * JSON Schema enforced via Gemini's structured output (responseSchema).
 * Keys are snake_case here (as the model outputs them) and are mapped to
 * the camelCase DB columns in aiContent.service.ts.
 */
export const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    analysis: {
      type: "OBJECT",
      properties: {
        audience: { type: "ARRAY", items: { type: "STRING" } },
        pain_points: { type: "ARRAY", items: { type: "STRING" } },
        benefits: { type: "ARRAY", items: { type: "STRING" } },
        marketing_angle: { type: "STRING" },
      },
      required: ["audience", "pain_points", "benefits", "marketing_angle"],
    },
    storyboard: {
      type: "OBJECT",
      properties: {
        scenes: {
          type: "ARRAY",
          items: {
            type: "OBJECT",
            properties: {
              scene_number: { type: "INTEGER" },
              description: { type: "STRING" },
              on_screen_text: { type: "STRING" },
            },
            required: ["scene_number", "description", "on_screen_text"],
          },
        },
      },
      required: ["scenes"],
    },
    script: {
      type: "OBJECT",
      properties: {
        voiceover: { type: "STRING" },
        tiktok_script: { type: "STRING" },
        ad_copy: { type: "STRING" },
        captions: { type: "ARRAY", items: { type: "STRING" } },
      },
      required: ["voiceover", "tiktok_script", "ad_copy", "captions"],
    },
    prompts: {
      type: "OBJECT",
      properties: {
        google_flow_prompt: { type: "STRING" },
        veo_prompt: { type: "STRING" },
        kling_prompt: { type: "STRING" },
        thumbnail_prompt: { type: "STRING" },
      },
      required: [
        "google_flow_prompt",
        "veo_prompt",
        "kling_prompt",
        "thumbnail_prompt",
      ],
    },
  },
  required: ["analysis", "storyboard", "script", "prompts"],
};

/** The subset of product data the model needs to build the package. */
export interface ProductBriefInput {
  title?: string | null;
  price?: string | null;
  description?: string | null;
  category?: string | null;
  platform?: string | null;
  /** string[] from the Json `features` column, or null. */
  features?: unknown;
}

/**
 * Formats the product into a compact text brief fed to the model as the
 * user content. Empty fields are omitted to keep the call cheap.
 */
export function buildProductBrief(input: ProductBriefInput): string {
  const lines: string[] = [];

  if (input.title) lines.push(`Title: ${input.title}`);
  if (input.price) lines.push(`Price: ${input.price}`);
  if (input.description) lines.push(`Description: ${input.description}`);
  if (input.category) lines.push(`Category: ${input.category}`);
  if (input.platform) lines.push(`Platform: ${input.platform}`);

  if (Array.isArray(input.features) && input.features.length > 0) {
    const features = input.features
      .filter((f): f is string => typeof f === "string" && f.length > 0)
      .map((f) => `- ${f}`)
      .join("\n");
    if (features) lines.push(`Key features:\n${features}`);
  }

  return lines.length > 0
    ? `Product details:\n${lines.join("\n")}`
    : "Product details: (none provided)";
}
