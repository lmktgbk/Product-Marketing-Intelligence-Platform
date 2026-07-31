import { genAI, GEMINI_MODEL } from "../../config/genai.js";
import { PipelineError } from "../../utils/pipelineError.js";
import {
  buildProductBrief,
  RESPONSE_SCHEMA,
  SYSTEM_PROMPT,
} from "./aiContent.prompt.js";
import * as aiContentRepository from "./aiContent.repository.js";
import {
  isRawAiResponse,
  type AiGeneratedContent,
  type RawAiResponse,
} from "./aiContent.types.js";

/**
 * AI Content Module (docs Module 6 / Section 4a).
 *
 * A SINGLE merged Gemini call generates the whole marketing package —
 * analysis, storyboard, script, and prompts — as one structured JSON
 * object, enforced by Gemini's responseSchema. On any failure the whole
 * call is discarded and can be retried (all-or-nothing).
 *
 * Failures surface as PipelineError("ai_generation", ...) so the pipeline
 * records the right failedAtStep.
 */

/**
 * Generates the full marketing package for a project and saves it.
 * Called by the background pipeline (processProject) at the "generating"
 * step. Throws PipelineError on any failure.
 */
export async function generateContent(projectId: string): Promise<void> {
  // 1. Load the product data the prompt is built from.
  const project = await aiContentRepository.getProductForGeneration(projectId);
  if (!project?.product) {
    throw new PipelineError("ai_generation", "Project or product not found");
  }

  const brief = buildProductBrief(project.product);

  // 2. One Gemini call with the schema enforcing the output shape.
  let text: string | undefined;
  try {
    const response = await genAI.models.generateContent({
      model: GEMINI_MODEL,
      contents: brief,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });
    text = response.text;
  } catch (err) {
    throw new PipelineError(
      "ai_generation",
      `Gemini API call failed: ${errorMessage(err)}`,
    );
  }

  if (!text) {
    throw new PipelineError("ai_generation", "Empty response from Gemini");
  }

  // 3. Parse and validate — malformed output never reaches the database.
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new PipelineError("ai_generation", "Model returned malformed JSON");
  }

  if (!isRawAiResponse(parsed)) {
    throw new PipelineError(
      "ai_generation",
      "Model response did not match the expected schema",
    );
  }

  // 4. Save all four sections in one transaction.
  try {
    await aiContentRepository.saveGeneratedContent(
      projectId,
      mapToColumns(parsed),
    );
  } catch (err) {
    throw new PipelineError(
      "ai_generation",
      `Failed to save generated content: ${errorMessage(err)}`,
    );
  }
}

/**
 * Maps the snake_case Gemini response to the camelCase DB column names.
 * Safe to cast directly — the response passed `isRawAiResponse`.
 */
function mapToColumns(raw: RawAiResponse): AiGeneratedContent {
  return {
    analysis: {
      audience: raw.analysis.audience,
      painPoints: raw.analysis.pain_points,
      benefits: raw.analysis.benefits,
      marketingAngle: raw.analysis.marketing_angle,
    },
    storyboard: {
      scenes: raw.storyboard.scenes.map((scene) => ({
        sceneNumber: scene.scene_number,
        description: scene.description,
        onScreenText: scene.on_screen_text,
      })),
    },
    script: {
      voiceover: raw.script.voiceover,
      tiktokScript: raw.script.tiktok_script,
      adCopy: raw.script.ad_copy,
      captions: raw.script.captions,
    },
    prompts: {
      googleFlowPrompt: raw.prompts.google_flow_prompt,
      veoPrompt: raw.prompts.veo_prompt,
      klingPrompt: raw.prompts.kling_prompt,
      thumbnailPrompt: raw.prompts.thumbnail_prompt,
    },
  };
}

/** Safely extracts an Error's message for logging. */
function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
