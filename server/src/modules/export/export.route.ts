import { Router } from "express";
import authenticate from "../../middleware/authenticate.js";
import { downloadJson, downloadMarkdown } from "./export.controller.js";

const router = Router();

/**
 * Download routes — require the owner's JWT, like all project routes.
 * The stored `exports` URLs point here; each request rebuilds the file.
 */
router.get("/:id/export/markdown", authenticate, downloadMarkdown);
router.get("/:id/export/json", authenticate, downloadJson);

export default router;
