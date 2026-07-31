/**
 * Custom error class for expected (operational) errors.
 * Extends the native Error with HTTP status code and operational flag.
 */
class ApiError extends Error {
  statusCode: number;
  errorCode: string | null;
  isOperational: boolean;

  constructor(
    statusCode: number,
    message: string,
    errorCode: string | null = null,
  ) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.errorCode = errorCode;
    this.isOperational = true;
  }
}

export default ApiError;
