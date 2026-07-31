import crypto from "crypto";
import ApiError from "../utils/apiError.js";

/**
 * Global Express error handler.
 *
 * Operational errors (thrown intentionally via ApiError with isOperational: true)
 * expose their message to the client — safe because we control the message.
 *
 * Unexpected errors return a generic message and a random reference ID.
 * The full error + stack is logged server-side with that same reference ID.
 */
const errorHandler = (err: Error, req: any, res: any, next: any) => {
  const statusCode = err instanceof ApiError ? err.statusCode : 500;
  const isOperational = err instanceof ApiError && err.isOperational;

  let message: string, ref: string | undefined;
  if (isOperational) {
    message = err.message;
  } else {
    ref = crypto.randomBytes(4).toString("hex");
    message = "Something went wrong";
  }

  console.error(`[${ref || "operational"}] ${statusCode} ${err.message}`);
  if (!isOperational) console.error(err.stack);

  res.status(statusCode).json({
    success: false,
    message,
    error: err instanceof ApiError ? err.errorCode : null,
    data: null,
    ...(ref && { reference: ref }),
  });
};

export default errorHandler;
