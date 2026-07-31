import { NextFunction, Request, Response } from "express";
import { createProjectSchema } from "../../schemas/project.schema.js";
import { errorResponse, successResponse } from "../../utils/response.js";
import * as projectService from "./projects.service.js";

/**
 * POST /api/projects
 * Validates, creates, returns { id, status } with 201.
 */
export async function create(req: Request, res: Response, next: NextFunction) {
  try {
    const parsed = createProjectSchema.safeParse(req.body);
    if (!parsed.success) {
      return errorResponse(res, parsed.error.issues[0].message, null, 400);
    }

    const result = await projectService.createProject(
      req.user!.id,
      parsed.data,
    );
    return successResponse(res, "Project created", result, 201);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/projects — list the user's projects.
 */
export async function list(req: Request, res: Response, next: NextFunction) {
  try {
    const projects = await projectService.listProjects(req.user!.id);
    return successResponse(res, "Projects retrieved", projects);
  } catch (err) {
    next(err);
  }
}

/**
 * GET /api/projects/:id — full package.
 */
export async function getById(
  req: Request<{ id: string }>,
  res: Response,
  next: NextFunction,
) {
  try {
    const project = await projectService.getProject(
      req.user!.id,
      req.params.id,
    );
    return successResponse(res, "Project retrieved", project);
  } catch (err) {
    next(err);
  }
}
