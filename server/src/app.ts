import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import "dotenv/config";

import errorHandler from "./middleware/errorHandler.js";
import { generalRateLimiter } from "./middleware/rateLimiter.js";

import projectRoutes from "./modules/projects/projects.route.js";
import exportRoutes from "./modules/export/export.route.js";

const app = express();

// Security Headers
app.use(helmet());

// CORS: relaxed in dev, strict in production
if (process.env.NODE_ENV === "development") {
  app.use(cors({ origin: true, credentials: true }));
} else {
  app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
}

// Request logging in dev only
if (process.env.NODE_ENV === "development") {
  app.use(morgan("dev"));
}

// Body parsing + cookies
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(generalRateLimiter);

// Health check (public)
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
});

// Routes
app.use("/api/projects", projectRoutes);
app.use("/api/projects", exportRoutes);

// Global error handler (must be last)
app.use(errorHandler);

export default app;
