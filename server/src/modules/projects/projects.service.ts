import ApiError from "../../utils/apiError.js";
import type { CreateProjectInput } from "../../schemas/project.schema.js";
import * as projectRepository from "./projects.repository.js";
import { extractProduct } from "../extraction/extraction.service.js";
import { generateContent } from "../aiContent/aiContent.service.js";
import { exportProject } from "../export/export.service.js";
import { PipelineError } from "../../utils/pipelineError.js";
import { isValidUuid } from "../../utils/uuidChecker.js";

/**
 * Creates the project, then kicks off background processing
 * fire-and-forget (not awaited) so the response returns fast.
 */
export async function createProject(userId: string, input: CreateProjectInput) {
  const project = await projectRepository.createProjectWithProduct(
    userId,
    input,
  );

  // Fire-and-forget: runs after the response is sent, in the same process.
  processProject(project.id);

  return { id: project.id, status: project.status };
}

/**
 * Lists the authenticated user's projects.
 */
export async function listProjects(userId: string) {
  return projectRepository.findByUserId(userId);
}

/**
 * Returns a full project or throws 404.
 * Ownership check: a user can only see their own project.
 */
export async function getProject(userId: string, id: string) {
  // checks if UUID format is correct else throw error
  if (!isValidUuid(id)) {
    throw new ApiError(404, "Project not found");
  }
  const project = await projectRepository.findFullById(id);

  if (!project || project.userId !== userId) {
    throw new ApiError(404, "Project not found");
  }

  return project;
}

/**
 * Background orchestration.
 * Walks a project through: extracting → generating → ai_done → export → complete.
 * Each step is isolated; failures are recorded, never thrown to the caller.
 */
async function processProject(projectId: string) {
  try {
    await projectRepository.updateStatus(projectId, "extracting");

    // Best-effort auto-fill from the product URL (Shopify only).
    // Never throws — silent skip on failure, per the module contract.
    await extractProduct(projectId);

    await projectRepository.updateStatus(projectId, "generating");

    // Single merged Gemini call → analysis, storyboard, script, prompts.
    // Throws PipelineError("ai_generation", ...) on failure.
    await generateContent(projectId);

    await projectRepository.updateStatus(projectId, "ai_done");

    // Packages what's generated (Markdown + JSON) and records the URLs.
    // Throws PipelineError("export", ...) on failure.
    await exportProject(projectId);

    await projectRepository.updateStatus(projectId, "complete");
  } catch (err: any) {
    // Never let background work die silently — record the failure.
    // Pipeline steps tag themselves (err.step); anything else is generic.
    const step =
      err instanceof PipelineError ? err.step : "background_processing";
    await projectRepository.updateStatus(
      projectId,
      "failed",
      step,
      err?.message || "Background processing failed",
    );
  }
}
