export const SUPABASE_URL = process.env.SUPABASE_URL!;
export const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY!;
export const JWKS_URI = `${SUPABASE_URL}/auth/v1/.well-known/jwks.json`;
export const SUPABASE_ISSUER = `${SUPABASE_URL}/auth/v1`;
