/**
 * Types for the AI Content module.
 *
 * Two shapes live here:
 *  - `RawAiResponse`  — what Gemini returns (snake_case keys, per the
 *                       response schema in aiContent.prompt.ts).
 *  - `AiGeneratedContent` — the same data mapped to camelCase, matching
 *                       the column names in the DB tables.
 */

/** Snake_case shape returned by Gemini (concrete types — validated by the type guard). */
export interface RawAiResponse {
  analysis: {
    audience: string[];
    pain_points: string[];
    benefits: string[];
    marketing_angle: string;
  };
  storyboard: {
    scenes: Array<{
      scene_number: number;
      description: string;
      on_screen_text: string;
    }>;
  };
  script: {
    voiceover: string;
    tiktok_script: string;
    ad_copy: string;
    captions: string[];
  };
  prompts: {
    google_flow_prompt: string;
    veo_prompt: string;
    kling_prompt: string;
    thumbnail_prompt: string;
  };
}

/** CamelCase shape, matching the DB column names, ready to save. */
export interface AiGeneratedContent {
  analysis: {
    audience: string[];
    painPoints: string[];
    benefits: string[];
    marketingAngle: string;
  };
  storyboard: {
    scenes: Array<{
      sceneNumber: number;
      description: string;
      onScreenText: string;
    }>;
  };
  script: {
    voiceover: string;
    tiktokScript: string;
    adCopy: string;
    captions: string[];
  };
  prompts: {
    googleFlowPrompt: string;
    veoPrompt: string;
    klingPrompt: string;
    thumbnailPrompt: string;
  };
}

/**
 * Type guard: confirms a parsed JSON value matches the expected schema.
 * The model is instructed to follow the schema, but a malformed response
 * must never reach the database — this is the last line of defense.
 */
export function isRawAiResponse(value: unknown): value is RawAiResponse {
  if (!value || typeof value !== "object") return false;

  const obj = value as Record<string, any>;

  const analysis = obj.analysis;
  if (!analysis || typeof analysis !== "object") return false;
  if (!isStringArray(analysis.audience)) return false;
  if (!isStringArray(analysis.pain_points)) return false;
  if (!isStringArray(analysis.benefits)) return false;
  if (typeof analysis.marketing_angle !== "string") return false;

  const storyboard = obj.storyboard;
  if (!storyboard || typeof storyboard !== "object") return false;
  if (!Array.isArray(storyboard.scenes)) return false;
  for (const scene of storyboard.scenes) {
    if (!scene || typeof scene !== "object") return false;
    if (typeof scene.scene_number !== "number") return false;
    if (typeof scene.description !== "string") return false;
    if (typeof scene.on_screen_text !== "string") return false;
  }

  const script = obj.script;
  if (!script || typeof script !== "object") return false;
  if (typeof script.voiceover !== "string") return false;
  if (typeof script.tiktok_script !== "string") return false;
  if (typeof script.ad_copy !== "string") return false;
  if (!isStringArray(script.captions)) return false;

  const prompts = obj.prompts;
  if (!prompts || typeof prompts !== "object") return false;
  if (typeof prompts.google_flow_prompt !== "string") return false;
  if (typeof prompts.veo_prompt !== "string") return false;
  if (typeof prompts.kling_prompt !== "string") return false;
  if (typeof prompts.thumbnail_prompt !== "string") return false;

  return true;
}

/** True when `value` is an array of non-empty strings. */
function isStringArray(value: unknown): value is string[] {
  if (!Array.isArray(value)) return false;
  return value.every((item) => typeof item === "string" && item.length > 0);
}
