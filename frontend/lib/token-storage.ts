/**
 * Per-tab session token storage.
 *
 * Stored in `sessionStorage` rather than `localStorage` so each browser tab
 * keeps an independent authenticated session (for example, a Brand session in
 * tab 1 and an Influencer session in tab 2) instead of overwriting each other.
 */

const ACCESS_TOKEN_KEY = "access_token"
const REFRESH_TOKEN_KEY = "refresh_token"

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null
  return window.sessionStorage.getItem(ACCESS_TOKEN_KEY)
}

export function getRefreshToken(): string | null {
  if (typeof window === "undefined") return null
  return window.sessionStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setSessionTokens(
  accessToken: string,
  refreshToken?: string | null,
): void {
  if (typeof window === "undefined") return
  window.sessionStorage.setItem(ACCESS_TOKEN_KEY, accessToken)
  if (refreshToken) {
    window.sessionStorage.setItem(REFRESH_TOKEN_KEY, refreshToken)
  }
  // Clear any legacy shared token so tabs never read stale localStorage state.
  window.localStorage.removeItem(ACCESS_TOKEN_KEY)
}

export function clearSessionTokens(): void {
  if (typeof window === "undefined") return
  window.sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  window.sessionStorage.removeItem(REFRESH_TOKEN_KEY)
  window.localStorage.removeItem(ACCESS_TOKEN_KEY)
}
