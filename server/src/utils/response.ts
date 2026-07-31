/**
 * Sends a success response with the standard format.
 */
export const successResponse = (
  res: any,
  message: string,
  data: any = null,
  statusCode: number = 200,
) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

/**
 * Sends an error response with the standard format.
 */
export const errorResponse = (
  res: any,
  message: string,
  data: any = null,
  statusCode: number = 400,
  errorCode: string | null = null,
) => {
  return res.status(statusCode).json({
    success: false,
    message,
    error: errorCode,
    data,
  });
};
