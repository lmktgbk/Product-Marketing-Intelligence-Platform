import rateLimit from "express-rate-limit";

/**
 * Limits all routes to 500 requests per 15 min per IP.
 * Protects against DDoS and accidental high-volume requests.
 */
export const generalRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests, please try again later",
    error: "RATE_LIMIT_EXCEEDED",
    data: null,
  },
});
