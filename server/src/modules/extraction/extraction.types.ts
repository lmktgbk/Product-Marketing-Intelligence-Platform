import type { Prisma } from "../../../prisma/generated/prisma/client";

/**
 * Shared types for the Product Extraction module.
 *
 * Extraction is strategy-based: each strategy knows how to read a
 * specific KIND of link (e.g. Shopify storefront JSON). The orchestrator
 * (extraction.service.ts) tries every strategy against the pasted URL and
 * uses the first one that returns data.
 */

/**
 * Extracted product data, in the same field names as the `products` table.
 * `rawPayload` holds the full source payload, stored in `rawExtraction`
 * for debugging.
 */
export interface ExtractedProduct {
  title?: string;
  price?: string;
  description?: string;
  category?: string;
  features?: string[];
  images?: string[];
  rawPayload: Prisma.InputJsonValue;
}

/**
 * A single extraction strategy.
 *
 * Contract: `tryExtract` NEVER throws. It returns the extracted data, or
 * null when the strategy doesn't apply to the URL or the attempt failed
 * (blocked, timeout, malformed response) — which is the silent-skip path.
 */
export interface ExtractionStrategy {
  /** Short identifier, used in logs. */
  name: string;
  tryExtract(url: string): Promise<ExtractedProduct | null>;
}
