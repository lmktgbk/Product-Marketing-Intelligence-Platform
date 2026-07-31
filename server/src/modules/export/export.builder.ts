import type {
  Analysis,
  Prisma,
  Product,
  Prompt,
  Script,
  Storyboard,
} from "../../../prisma/generated/prisma/client";

/**
 * Export Module — packaging (docs Module 7).
 *
 * This module does NOT generate content. It collects what already exists
 * (product data + the four generated sections) and packages it for the
 * user: a Markdown document and a JSON payload. The PDF packaging step
 * (Puppeteer) is a planned follow-up using the same source data.
 */

/**
 * Everything the export needs, in the shape `projects.repository`
 * `findFullById` returns (only the fields the builders touch).
 */
export interface ExportSource {
  url: string;
  product: Product | null;
  analysis: Analysis | null;
  storyboard: Storyboard | null;
  script: Script | null;
  prompt: Prompt | null;
}

/** The packaged artifacts. */
export interface BuiltExport {
  markdown: string;
  json: Prisma.InputJsonValue;
}

/** Builds the Markdown + JSON exports from a fully-generated project. */
export function buildExport(source: ExportSource): BuiltExport {
  const { product } = source;

  const title = product?.title?.trim() || "Untitled Product";
  const lines: string[] = [];

  // Header — original URL and platform for reference.
  lines.push(`# ${title}`);
  lines.push("");
  lines.push(`**Source URL:** ${source.url}`);
  lines.push("");
  if (product?.platform) lines.push(`**Platform:** ${product.platform}`);
  if (product?.price) lines.push(`**Price:** ${product.price}`);
  if (product?.category) lines.push(`**Category:** ${product.category}`);
  lines.push("");

  // Product details.
  lines.push("## Product Details");
  lines.push("");
  if (product?.description) {
    lines.push(product.description);
    lines.push("");
  }
  const features = stringArray(product?.features);
  if (features.length > 0) {
    lines.push("**Key Features:**");
    lines.push("");
    for (const feature of features) lines.push(`- ${feature}`);
    lines.push("");
  }

  appendAnalysis(lines, source.analysis);
  appendStoryboard(lines, source.storyboard);
  appendScript(lines, source.script);
  appendPrompts(lines, source.prompt);

  return {
    markdown: lines.join("\n").trimEnd() + "\n",
    json: buildJson(source),
  };
}

function appendAnalysis(lines: string[], analysis: Analysis | null) {
  lines.push("## Marketing Analysis");
  lines.push("");
  if (!analysis) {
    lines.push("_Not generated yet._");
    lines.push("");
    return;
  }
  appendList(lines, "**Target Audience:**", stringArray(analysis.audience));
  appendList(lines, "**Pain Points:**", stringArray(analysis.painPoints));
  appendList(lines, "**Key Benefits:**", stringArray(analysis.benefits));
  if (analysis.marketingAngle) {
    lines.push(`**Marketing Angle:** ${analysis.marketingAngle}`);
    lines.push("");
  }
}

function appendStoryboard(lines: string[], storyboard: Storyboard | null) {
  lines.push("## Storyboard");
  lines.push("");
  const scenes = sceneList(storyboard?.scenes);
  if (scenes.length === 0) {
    lines.push("_Not generated yet._");
    lines.push("");
    return;
  }
  scenes.forEach((scene, i) => {
    const label = scene.onScreenText
      ? `Scene ${scene.sceneNumber ?? i + 1} — ${scene.onScreenText}`
      : `Scene ${scene.sceneNumber ?? i + 1}`;
    lines.push(`### ${label}`);
    if (scene.description) lines.push(scene.description);
    lines.push("");
  });
}

function appendScript(lines: string[], script: Script | null) {
  lines.push("## Video Script");
  lines.push("");
  if (!script) {
    lines.push("_Not generated yet._");
    lines.push("");
    return;
  }
  lines.push("**Voiceover:**");
  lines.push("");
  if (script.voiceover) lines.push(script.voiceover);
  lines.push("");
  if (script.tiktokScript) {
    lines.push("**TikTok Script:**");
    lines.push("");
    lines.push(script.tiktokScript);
    lines.push("");
  }
  if (script.adCopy) {
    lines.push("**Ad Copy:**");
    lines.push("");
    lines.push(script.adCopy);
    lines.push("");
  }
  const captions = stringArray(script.captions);
  if (captions.length > 0) {
    lines.push("**Caption Variants:**");
    lines.push("");
    captions.forEach((caption, i) => {
      lines.push(`${i + 1}. ${caption}`);
    });
    lines.push("");
  }
}

function appendPrompts(lines: string[], prompt: Prompt | null) {
  lines.push("## Generation Prompts");
  lines.push("");
  if (!prompt) {
    lines.push("_Not generated yet._");
    lines.push("");
    return;
  }
  appendPrompt(lines, "**Google Flow Prompt:**", prompt.googleFlowPrompt);
  appendPrompt(lines, "**Veo Prompt:**", prompt.veoPrompt);
  appendPrompt(lines, "**Kling Prompt:**", prompt.klingPrompt);
  appendPrompt(lines, "**Thumbnail Prompt:**", prompt.thumbnailPrompt);
}

function appendPrompt(lines: string[], label: string, value: string | null) {
  if (!value) return;
  lines.push(label);
  lines.push("");
  lines.push(value);
  lines.push("");
}

function appendList(lines: string[], label: string, items: string[]) {
  if (items.length === 0) return;
  lines.push(label);
  lines.push("");
  for (const item of items) lines.push(`- ${item}`);
  lines.push("");
}

/** JSON export — the same content, machine-readable. */
function buildJson(source: ExportSource): Prisma.InputJsonValue {
  const { product, analysis, storyboard, script, prompt } = source;
  return {
    source_url: source.url,
    product: {
      title: product?.title,
      price: product?.price,
      description: product?.description,
      category: product?.category,
      platform: product?.platform,
      features: product?.features,
      images: product?.images,
    },
    analysis: analysis
      ? {
          audience: analysis.audience,
          pain_points: analysis.painPoints,
          benefits: analysis.benefits,
          marketing_angle: analysis.marketingAngle,
        }
      : null,
    storyboard: storyboard
      ? { scenes: storyboard.scenes }
      : null,
    script: script
      ? {
          voiceover: script.voiceover,
          tiktok_script: script.tiktokScript,
          ad_copy: script.adCopy,
          captions: script.captions,
        }
      : null,
    prompts: prompt
      ? {
          google_flow_prompt: prompt.googleFlowPrompt,
          veo_prompt: prompt.veoPrompt,
          kling_prompt: prompt.klingPrompt,
          thumbnail_prompt: prompt.thumbnailPrompt,
        }
      : null,
  };
}

function stringArray(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];
}

interface SceneLike {
  sceneNumber?: number | null;
  description?: string | null;
  onScreenText?: string | null;
}

function sceneList(value: unknown): SceneLike[] {
  return Array.isArray(value) ? (value as SceneLike[]) : [];
}
