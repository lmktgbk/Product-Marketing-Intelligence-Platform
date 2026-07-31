import jwt from "jsonwebtoken";
import jwksClient from "jwks-rsa";
import { NextFunction, Request, Response } from "express";
import ApiError from "../utils/apiError.js";
import { JWKS_URI, SUPABASE_ANON_KEY, SUPABASE_ISSUER } from "../config/supabase.js";

/**
 * Creates a JWKS client that retrieves public signing keys
 * from Supabase's JSON Web Key Set (JWKS) endpoint.
 *
 * The `apikey` header is required — Supabase's gateway returns 401
 * when fetching the JWKS without it.
 */
const client = jwksClient({
  jwksUri: JWKS_URI,
  requestHeaders: { apikey: SUPABASE_ANON_KEY },
});

/**
 * Retrieves the appropriate public key used to verify
 * the JWT signature based on the token's Key ID (kid).
 */
function getKey(header: jwt.JwtHeader, callback: jwt.SigningKeyCallback) {
  client.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    if (!key) return callback(new Error("Signing key not found"));
    callback(null, key.getPublicKey());
  });
}

/**
 * Authenticates incoming requests by validating the user's JWT.
 *
 * The middleware:
 * - Retrieves the token from either a cookie or Authorization header.
 * - Verifies the signature with Supabase's public key.
 * - Pins the token to this project via the issuer.
 * - Attaches the user (id, email, role) to req.user.
 */
const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    /**
     * Retrieves the JWT from:
     * 1. HTTP-only cookie ("sb-auth"), or
     * 2. Authorization header using the Bearer scheme.
     */
    const token =
      req.cookies?.["sb-auth"] ||
      (req.headers.authorization?.startsWith("Bearer ") &&
        req.headers.authorization.split(" ")[1]);

    /**
     * Prevents unauthenticated access when no token is provided.
     */
    if (!token) {
      throw new ApiError(401, "Not authenticated");
    }

    /**
     * Verifies the JWT signature AND pins it to this Supabase project:
     * - issuer must be our Supabase auth endpoint
     * - the token's "kid" must exist in our project's JWKS, so signatures
     *   from other Supabase projects are rejected
     */
    const decoded = await new Promise<jwt.JwtPayload>((resolve, reject) => {
      jwt.verify(
        token,
        getKey,
        {
          algorithms: ["ES256", "RS256"], // ES256 is what supabase issues, RS256 will be only for rollback(no cost)
          issuer: SUPABASE_ISSUER,
        },
        (err, decoded) => {
          if (err) return reject(err);
          resolve(decoded as jwt.JwtPayload);
        },
      );
    });

    /**
     * Supabase stores the user UUID in the "sub" claim, not "id".
     * Reject tokens that carry no user identifier.
     */
    if (!decoded.sub) {
      throw new ApiError(401, "Invalid token");
    }

    /**
     * Stores a normalized user on req.user so downstream
     * middleware and route handlers can access req.user.id.
     */
    req.user = {
      id: decoded.sub,
      email: typeof decoded.email === "string" ? decoded.email : undefined,
      role: typeof decoded.role === "string" ? decoded.role : undefined,
    };

    next();
  } catch (err) {
    /**
     * Any verification failure is an authentication failure.
     * Distinguish expiry for a friendlier message; everything
     * else (bad signature, unknown kid, malformed token) is invalid.
     */
    if (err instanceof jwt.TokenExpiredError) {
      return next(new ApiError(401, "Session expired, please log in again"));
    }
    return next(new ApiError(401, "Invalid token"));
  }
};

export default authenticate;
