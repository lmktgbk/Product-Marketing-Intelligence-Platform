import { GoogleGenAI } from "@google/genai";

/**
 * Gemini AI client + model config, matching the config pattern used for
 * Supabase and Prisma (single export, read from env).
 *
 * The model ID is driven by the GEMINI_MODEL env var so it can be changed
 * without touching code (e.g. gemini-3.5-flash-lite -> gemini-3.6-flash).
 */
export const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export const GEMINI_MODEL = process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite";
