import type { Prisma } from "../../../prisma/generated/prisma/client";
import type { ExtractedProduct, ExtractionStrategy } from "./extraction.types.js";

/**
 * Shopify strategy — one strategy inside the extraction module.
 *
 * Shopify stores expose the product page URL with `.json` appended as a
 * public storefront endpoint, e.g. https://store.com/products/<handle>.json
 * — no auth, no bot detection (verified live against real stores).
 *
 * This is the only platform known to cooperate with plain HTTP. Shopee and
 * TikTok Shop block automation, so they have no strategy of their own and
 * fall through to manual entry (the expected path).
 */

const SHOPIFY_TIMEOUT_MS = 8000;
const MAX_FEATURES = 10;
const MAX_IMAGES = 10;
const MAX_DESCRIPTION_LENGTH = 5000;
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 " +
  "(KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

/**
 * Shopify payload shape — only the fields we consume are typed; the full
 * response is stored raw in `rawExtraction` for debugging.
 */
interface ShopifyProductPayload {
  product?: {
    title?: unknown;
    body_html?: unknown;
    product_type?: unknown;
    tags?: unknown;
    variants?: Array<{ price?: unknown }>;
    images?: Array<{ src?: unknown }>;
  };
}

/** Mapped product fields, matching the names in the `products` table. */
interface MappedProduct {
  title?: string;
  price?: string;
  description?: string;
  category?: string;
  features?: string[];
  images?: string[];
}

/**
 * The Shopify extraction strategy, registered in the orchestrator's
 * strategy list (extraction.service.ts).
 */
export const shopifyStrategy: ExtractionStrategy = {
  name: "shopify",

  async tryExtract(url: string): Promise<ExtractedProduct | null> {
    const payload = await fetchShopifyProduct(url);
    if (!payload) return null;

    const mapped = mapShopifyProduct(payload);
    if (!mapped) return null;

    return {
      ...mapped,
      // The raw payload is arbitrary JSON from an untrusted source; widen
      // it to Prisma's JSON input type so it can be stored as-is.
      rawPayload: payload as unknown as Prisma.InputJsonValue,
    };
  },
};

/**
 * Fetches the Shopify storefront JSON for a product URL.
 * Returns the parsed payload, or null on any failure (silent skip).
 */
async function fetchShopifyProduct(
  url: string,
): Promise<ShopifyProductPayload | null> {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return null;
  }

  // Only web links can be attempted.
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }

  // Shopify gate: Shopify product links always look like
  // <origin>/products/<handle>. Shopee / TikTok Shop / Lazada links
  // don't match, so they're skipped without a single request.
  const match = parsed.pathname.match(/^\/products\/([^/]+)\/?$/);
  if (!match) return null;

  const jsonUrl = `${parsed.origin}/products/${match[1]}.json`;

  let res: Response;
  try {
    res = await fetch(jsonUrl, {
      headers: {
        "User-Agent": USER_AGENT,
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(SHOPIFY_TIMEOUT_MS),
    });
  } catch (err) {
    // Network failure or timeout — log it, skip silently.
    console.error(`[extraction] Fetch failed for ${jsonUrl}:`, err);
    return null;
  }

  // A non-OK status means "not a Shopify store / bad handle" — the
  // expected case, so it's skipped quietly (no log noise).
  if (!res.ok) return null;

  try {
    return (await res.json()) as ShopifyProductPayload;
  } catch {
    return null;
  }
}

/**
 * Converts a Shopify product JSON payload into our Product field names.
 * Returns null if the payload doesn't look like a Shopify product.
 */
function mapShopifyProduct(
  payload: ShopifyProductPayload,
): MappedProduct | null {
  const product = payload.product;
  if (!product || typeof product !== "object") return null;

  const mapped: MappedProduct = {};

  if (typeof product.title === "string") {
    mapped.title = product.title;
  }

  if (typeof product.body_html === "string") {
    mapped.description = cleanHtml(product.body_html);
  }

  const price = product.variants?.[0]?.price;
  if (typeof price === "string" && price.trim() !== "") {
    mapped.price = price;
  }

  if (
    typeof product.product_type === "string" &&
    product.product_type.trim() !== ""
  ) {
    mapped.category = product.product_type;
  }

  // Shopify returns `tags` as a comma-separated STRING (not an array).
  // Normalize to an array, then filter store-internal junk like
  // "brand::cfId => ..." before keeping the top few.
  if (typeof product.tags === "string" || Array.isArray(product.tags)) {
    const rawTags = Array.isArray(product.tags)
      ? product.tags
      : product.tags.split(",");
    const features = rawTags
      .map((tag) => (typeof tag === "string" ? tag.trim() : ""))
      .filter((tag) => tag !== "" && !tag.includes("::"))
      .slice(0, MAX_FEATURES);
    if (features.length > 0) mapped.features = features;
  }

  if (Array.isArray(product.images)) {
    const images = product.images
      .map((image) => image?.src)
      .filter((src): src is string => typeof src === "string")
      .slice(0, MAX_IMAGES);
    if (images.length > 0) mapped.images = images;
  }

  return mapped;
}

/**
 * Strips HTML tags from Shopify's body_html, collapses whitespace,
 * and caps the length so descriptions stay manageable.
 */
function cleanHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_DESCRIPTION_LENGTH);
}
