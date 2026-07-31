/**
 * Matches a standard UUID: 8-4-4-4-12 hex digit groups.
 */
export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Returns true only if the string is a well-formed UUID.
 */
export function isValidUuid(value: string): boolean {
  return UUID_RE.test(value);
}
