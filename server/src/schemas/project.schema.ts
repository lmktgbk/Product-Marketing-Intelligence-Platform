import { z } from "zod";

/**
 * Validates the body of POST /api/projects.
 * Same rules the frontend will eventually mirror.
 */
export const createProjectSchema = z.object({
  url: z.url("Valid product URL is required"),
  title: z.string().min(1, "Title is required"),
  price: z.string().min(1, "Price is required"),
  description: z.string().min(1, "Description is required"),
  category: z.string().optional(),
  platform: z.enum(["Shopee", "TikTok Shop", "Lazada", "Other"]).optional(),
  features: z.array(z.string()).max(3).optional(),
});

// Derives the TS type from the schema — one source of truth.
export type CreateProjectInput = z.infer<typeof createProjectSchema>;
