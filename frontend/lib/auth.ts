import { api } from "./axios"
import { clearSessionTokens, getRefreshToken } from "./token-storage"

export async function signup(data: {
  email: string
  password: string
  role: "BRAND" | "INFLUENCER"
}) {
  const res = await api.post("/auth/signup", data)
  return res.data
}

export async function login(data: {
  email: string
  password: string
}) {
  const res = await api.post("/auth/login", data)
  return res.data
}

export async function logout() {
  const refreshToken = getRefreshToken()
  try {
    await api.post(
      "/auth/logout",
      undefined,
      refreshToken ? { headers: { "x-refresh-token": refreshToken } } : undefined,
    )
  } finally {
    // Clear this tab's tokens without affecting other open tabs.
    clearSessionTokens()
  }
}

export async function setPassword(data: {
  setup_token: string
  password: string
}) {
  const res = await api.post("/auth/set-password", data)
  return res.data // { access_token, role }
}