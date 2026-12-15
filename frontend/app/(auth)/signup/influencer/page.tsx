"use client"

import { useState } from "react"
import { FadeIn } from "@/components/motion/fade-in"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useRouter } from "next/navigation"
import { signup } from "@/lib/auth"
import { Input } from "@/components/ui/input"
import { PasswordInput } from "@/components/ui/password-input"
import { Label } from "@/components/ui/label"
import { setSessionTokens } from "@/lib/token-storage"
import Link from "next/link"
import { GoogleAuthButton } from "@/components/auth/google-signup-button"
import { errorMessage } from "@/lib/types"
import { SLOW_REQUEST_MESSAGE, useSlowRequestHint } from "@/lib/slow-request"
import { AuthBrand } from "@/components/auth/auth-brand"

export default function InfluencerSignupPage() {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const slow = useSlowRequestHint(loading)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    setLoading(true)

    const form = e.currentTarget
    const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim()
    const password = (form.elements.namedItem("password") as HTMLInputElement).value

    try {
      const data = await signup({
        email,
        password,
        role: "INFLUENCER",
      })

      setSessionTokens(data.access_token, data.refresh_token)
      router.push("/dashboard/influencer")
    } catch (err) {
      setError(errorMessage(err, "Signup failed. Please try again."))
    } finally {
      setLoading(false)
    }
  }

  return (
    <FadeIn>
    <main className="min-h-screen flex items-center justify-center px-6 py-12 bg-[#09090B]">
    <div className="flex flex-col w-full max-w-sm">
      <AuthBrand />
    <Card className="w-full max-w-sm bg-[#111114] border-white/10 p-7 sm:p-8 shadow-2xl">
      <div className="space-y-1.5 mb-6">
        <span className="inline-flex items-center rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-wider text-zinc-400">
          Creator Account
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
          Join as a creator
        </h1>
        <p className="text-sm text-zinc-400">
          Get matched with vetted brands &amp; track your growth
        </p>
      </div>

      {error && (
        <div className="mb-4 rounded-lg bg-red-500/10 border border-red-500/20 px-4 py-3 text-sm text-red-400">
          {error}
        </div>
      )}

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div className="space-y-2">
          <Label htmlFor="email" className="text-gray-300">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            required
            placeholder="name@example.com"
            className="bg-white/5 border-white/10 text-white placeholder:text-gray-500 focus-visible:ring-white/20"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password" className="text-gray-300">Password</Label>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="new-password"
            required
            className="bg-white/5 border-white/10 text-white focus-visible:ring-white/20"
          />
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full mt-2 font-semibold"
        >
          {loading ? "Creating account..." : "Create Creator Account"}
        </Button>

        {slow && (
          <p className="text-center text-xs text-gray-400" role="status">
            {SLOW_REQUEST_MESSAGE}
          </p>
        )}
      </form>

      <div className="mt-6 space-y-4">
        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <span className="w-full border-t border-white/10" />
          </div>
          <div className="relative flex justify-center text-xs uppercase">
            <span className="bg-peacock-surface px-2 text-gray-500">Or continue with</span>
          </div>
        </div>

        <div className="flex justify-center">
          <GoogleAuthButton role="INFLUENCER" />
        </div>
      </div>
    </Card>
    <p className="mt-6 text-center text-sm text-gray-400">
      Already have an account?{" "}
      <Link
        href="/login"
        className="text-white font-medium hover:underline underline-offset-4"
      >
        Log in
      </Link>
    </p>
    </div>
  </main>
  </FadeIn>
  )
}
