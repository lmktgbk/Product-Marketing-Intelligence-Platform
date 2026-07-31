import prisma from "../../config/prisma.js";
import type { AiGeneratedContent } from "./aiContent.types.js";

/**
 * AI Content data access layer — reads the product input for the prompt
 * and writes the generated content in one atomic transaction.
 */

/**
 * Fetches the project + product fields needed to build the product brief.
 */
export function getProductForGeneration(projectId: string) {
  return prisma.project.findUnique({
    where: { id: projectId },
    select: {
      product: {
        select: {
          title: true,
          price: true,
          description: true,
          category: true,
          platform: true,
          features: true,
        },
      },
    },
  });
}

/**
 * Saves all four generated sections in ONE transaction.
 * If any insert fails, none are written — the project stays clean and the
 * whole generation can be retried (all-or-nothing, per docs Section 4a).
 */
export function saveGeneratedContent(
  projectId: string,
  content: AiGeneratedContent,
) {
  return prisma.$transaction([
    prisma.analysis.create({
      data: {
        projectId,
        audience: content.analysis.audience,
        painPoints: content.analysis.painPoints,
        benefits: content.analysis.benefits,
        marketingAngle: content.analysis.marketingAngle,
      },
    }),
    prisma.storyboard.create({
      data: {
        projectId,
        scenes: content.storyboard.scenes,
      },
    }),
    prisma.script.create({
      data: {
        projectId,
        voiceover: content.script.voiceover,
        tiktokScript: content.script.tiktokScript,
        adCopy: content.script.adCopy,
        captions: content.script.captions,
      },
    }),
    prisma.prompt.create({
      data: {
        projectId,
        googleFlowPrompt: content.prompts.googleFlowPrompt,
        veoPrompt: content.prompts.veoPrompt,
        klingPrompt: content.prompts.klingPrompt,
        thumbnailPrompt: content.prompts.thumbnailPrompt,
      },
    }),
  ]);
}
