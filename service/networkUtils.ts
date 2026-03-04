/**
 * Detects if an error from axios/fetch is due to no internet or network failure.
 */
export function isNetworkError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const err = error as { code?: string; message?: string; response?: unknown; request?: unknown };
  if (err.code === "ERR_NETWORK") return true;
  if (err.message === "Network Error") return true;
  // Request was made but no response (e.g. timeout, no connection)
  if (err.response === undefined && err.request !== undefined) return true;
  return false;
}
