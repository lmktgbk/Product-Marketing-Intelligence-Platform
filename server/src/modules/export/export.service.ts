import { PipelineError } from "../../utils/pipelineError.js";
import { findFullById } from "../projects/projects.repository.js";
import { buildExport } from "./export.builder.js";
import { upsertExport } from "./export.repository.js";

/**
 * Export Module — service (docs Module 7).
 *
 * Packages an already-generated project into Markdown (+ JSON) and records
 * the download URLs in the `exports` table. Does not generate content.
 *
 * Called by the background pipeline at the "export" step. Throws
 * PipelineError("export", ...) on failure so the pipeline records the
 * right failedAtStep.
 */
export async function exportProject(projectId: string): Promise<void> {
  // 1. Load everything generated so far.
  const project = await findFullById(projectId);
  if (!project) {
    throw new PipelineError("export", "Project not found");
  }

  // 2. Package it (no content generation here).
  const { markdown } = buildExport(project);

  // 3. Persist the download URL. The download route streams the markdown
  //    on demand, so the URL is stable and survives redeploys.
  const markdownUrl = `${process.env.PUBLIC_URL}/api/projects/${projectId}/export/markdown`;
  try {
    await upsertExport(projectId, markdownUrl);
  } catch (err) {
    throw new PipelineError(
      "export",
      `Failed to save export row: ${errorMessage(err)}`,
    );
  }
}

/** Safely extracts an Error's message for logging. */
function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}
