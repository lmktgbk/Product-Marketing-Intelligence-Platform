import { Router } from "express";
import authenticate from "../../middleware/authenticate.js";
import { create, getById, list } from "./projects.controller.js";

const router = Router();

/**
 * All project routes require an authenticated Supabase JWT.
 * authenticate runs first → sets req.user → then the controller.
 */
router.post("/", authenticate, create);
router.get("/", authenticate, list);
router.get("/:id", authenticate, getById);

export default router;
