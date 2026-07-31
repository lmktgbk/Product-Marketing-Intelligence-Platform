import { NextFunction, Request, Response } from "express";
import * as projectService from "../projects/projects.service.js";
import { buildExport } from "./export.builder.js";

/**
 * GET /api/projects/:id/export/markdown
 * Streams the project's Markdown package as a downloadable file.
 * Ownership + content-ready checks happen in projectService.getProject.
 */
export async function downloadMarkdown(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const project = await projectService.getProject(req.user!.id, req.params.id);
    const { markdown } = buildExport(project);

    res.setHeader("Content-Type", "text/markdown; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${slugify(project.product?.title)}.md"`,
    );
    return res.send(markdown);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/projects/:id/export/json
 * Streams the same package as machine-readable JSON.
 */
export async function downloadJson(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const project = await projectService.getProject(req.user!.id, req.params.id);
    const { json } = buildExport(project);

    res.setHeader("Content-Type", "application/json; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${slugify(project.product?.title)}.json"`,
    );
    return res.json(json);
  } catch (err) {
    next(err);
  }
}

/** "Wireless Earbuds Pro" → "wireless-earbuds-pro" (fallback: "export"). */
function slugify(title?: string | null): string {
  const slug = (title ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || "export";
}
