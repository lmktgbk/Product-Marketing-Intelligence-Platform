import type { Prisma } from "../../../prisma/generated/prisma/client";
import * as extractionRepository from "./extraction.repository.js";
import { shopifyStrategy } from "./shopify.strategy.js";
import type { ExtractionStrategy } from "./extraction.types.js";

/**
 * Product Extraction module — best-effort auto-fill (docs Module 5).
 *
 * Extraction is STRATEGY-BASED: the orchestrator tries to read product
 * data from whatever link the user pasted, using a list of known
 * strategies. Each strategy handles one KIND of link (currently Shopify
 * storefront JSON). The first strategy that returns data wins.
 *
 * Platforms that block automation — Shopee, TikTok Shop — have no strategy
 * of their own, so their links fall through to manual entry. That's the
 * expected path: extraction is an enhancement, never a blocker.
 *
 * Contract: `extractProduct` NEVER throws. Every failure path logs and
 * returns quietly.
 */

/**
 * Registered strategies, tried in order. Adding a new source later is
 * just appending to this list — the orchestrator never changes.
 */
const strategies: ExtractionStrategy[] = [shopifyStrategy];

/**
 * Attempts to auto-fill a project's product from its URL.
 * Called by the background pipeline (processProject) between the
 * "extracting" and "generating" status steps.
 */
export async function extractProduct(projectId: string): Promise<void> {
  try {
    const project =
      await extractionRepository.findProjectWithProduct(projectId);
    if (!project?.product) return;

    for (const strategy of strategies) {
      const result = await strategy.tryExtract(project.url);
      if (!result) continue; // strategy didn't apply / failed → silent skip

      // Fill only fields the user left empty — manual entries are never
      // overwritten, even if extraction returns a different value.
      const current = project.product;
      const data: {
        title?: string;
        price?: string;
        description?: string;
        category?: string;
        features?: string[];
        images?: string[];
        rawExtraction?: Prisma.InputJsonValue;
        extractedAt?: Date;
      } = {};

      if (result.title && !current.title) data.title = result.title;
      if (result.price && !current.price) data.price = result.price;
      if (result.description && !current.description) {
        data.description = result.description;
      }
      if (result.category && !current.category) {
        data.category = result.category;
      }
      if (result.features && result.features.length > 0 && !current.features) {
        data.features = result.features;
      }
      if (result.images && result.images.length > 0 && !current.images) {
        data.images = result.images;
      }

      // A successful extraction is always recorded — for debugging, and so
      // the client can later show an "auto-filled from link" state.
      data.rawExtraction = result.rawPayload;
      data.extractedAt = new Date();

      await extractionRepository.updateProduct(projectId, data);
      return; // first successful strategy wins
    }
  } catch (err) {
    console.error(`[extraction] Failed for project ${projectId}:`, err);
  }
}
