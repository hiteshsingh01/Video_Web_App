import { Request, Response, NextFunction } from "express";

export enum ErrorCode {
  AUTH_INVALID_CREDENTIALS = "AUTH_001",
  AUTH_UNAUTHORIZED = "AUTH_002",
  AUTH_FORBIDDEN = "AUTH_003",
  AUTH_USER_EXISTS = "AUTH_004",
  DOWNLOAD_NOT_FOUND = "DOWNLOAD_001",
  DOWNLOAD_INVALID_URL = "DOWNLOAD_002",
  DOWNLOAD_FAILED = "DOWNLOAD_003",
  QUEUE_FULL = "QUEUE_001",
  QUEUE_ERROR = "QUEUE_002",
  AI_API_ERROR = "AI_001",
  AI_QUOTA_EXCEEDED = "AI_002",
  VALIDATION_ERROR = "SYSTEM_001",
  INTERNAL_SERVER_ERROR = "SYSTEM_002",
}

export class AppError extends Error {
  public readonly errorCode: ErrorCode;
  public readonly statusCode: number;
  public readonly details: any;

  constructor(errorCode: ErrorCode, message: string, statusCode: number = 400, details: any = null) {
    super(message);
    this.errorCode = errorCode;
    this.statusCode = statusCode;
    this.details = details;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export interface ErrorResponse {
  errorCode: ErrorCode;
  message: string;
  details: any;
  timestamp: string;
  requestId: string;
}

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
) {
  const requestId = (req.headers["x-request-id"] as string) || `req-${Math.random().toString(36).substr(2, 9)}`;
  const timestamp = new Date().toISOString();

  let statusCode = 500;
  let errorCode = ErrorCode.INTERNAL_SERVER_ERROR;
  let message = "An unexpected server error occurred.";
  let details = null;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    errorCode = err.errorCode;
    message = err.message;
    details = err.details;
  } else if (err.name === "ValidationError") {
    // Handling Mongoose or standard schema validations if any
    statusCode = 400;
    errorCode = ErrorCode.VALIDATION_ERROR;
    message = err.message;
  } else if (err.code === "P2002") {
    // Prisma unique constraint violation error
    statusCode = 409;
    errorCode = ErrorCode.AUTH_USER_EXISTS;
    message = "A record with this unique value already exists.";
  }

  // Server-side stack trace logging
  console.error(`[Error] Request ${requestId} failed at ${timestamp}:`);
  console.error(`- Route: ${req.method} ${req.originalUrl}`);
  console.error(`- Code: ${errorCode}`);
  console.error(`- Message: ${err.message}`);
  if (err.stack) {
    console.error(err.stack);
  }

  const response: ErrorResponse = {
    errorCode,
    message,
    details,
    timestamp,
    requestId,
  };

  res.status(statusCode).json(response);
}
