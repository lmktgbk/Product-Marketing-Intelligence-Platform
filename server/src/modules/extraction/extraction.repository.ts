import prisma from "../../config/prisma.js";
import type { Prisma } from "../../../prisma/generated/prisma/client";

/**
 * Product extraction data access layer.
 *
 * Sits between the extraction service and Prisma. Keeps the DB details
 * here so the service stays focused on orchestration (fetching + mapping).
 */

/**
 * Fetches the project's URL and its product row in one query.
 *
 * The service needs the URL to know what to fetch, and the current
 * product values so it only fills fields the user left empty.
 */
export function findProjectWithProduct(projectId: string) {
  return prisma.project.findUnique({
    where: { id: projectId },
    select: {
      url: true,
      product: true,
    },
  });
}

/**
 * Writes the auto-filled values back to the product row.
 *
 * Only the keys present in `data` are updated — every other column is
 * untouched, so manually-entered fields are never overwritten.
 *
 * `rawExtraction` stores the full source payload for debugging.
 * `extractedAt` records when auto-fill last succeeded.
 */
export function updateProduct(
  projectId: string,
  data: {
    title?: string;
    price?: string;
    description?: string;
    category?: string;
    features?: string[];
    images?: string[];
    rawExtraction?: Prisma.InputJsonValue;
    extractedAt?: Date;
  },
) {
  return prisma.product.update({
    where: { projectId },
    data,
  });
}
