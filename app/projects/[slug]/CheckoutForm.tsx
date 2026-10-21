
'use client'

import { useState } from 'react'

type CheckoutFormProps = {
  projectSlug: string
  priceKobo: number
}

export default function CheckoutForm({
  projectSlug,
  priceKobo,
}: CheckoutFormProps) {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          fullName,
          email,
          projectSlug,
        }),
      })


const responseText = await response.text()



let result: {
  error?: string
  authorizationUrl?: string
} = {}

if (responseText.trim()) {
  try {
    result = JSON.parse(responseText)
  } catch {
    throw new Error(
      `The server returned an invalid response (HTTP ${response.status}). Check your VS Code terminal.`
    )
  }
}

if (!response.ok) {
  throw new Error(
    result.error ||
      `Checkout failed (HTTP ${response.status}). Check your VS Code terminal.`
  )
}

if (
  typeof result.authorizationUrl !== 'string' ||
  !result.authorizationUrl.startsWith('https://checkout.paystack.com/')
) {
  throw new Error(
    'No valid Paystack checkout link was returned. Check your VS Code terminal.'
  )
}

window.location.assign(result.authorizationUrl)


      if (!response.ok) {
        throw new Error(result.error || 'Unable to start checkout.')
      }

      if (
        typeof result.authorizationUrl !== 'string' ||
        !result.authorizationUrl.startsWith('https://checkout.paystack.com/')
      ) {
        throw new Error('Paystack returned an invalid checkout link.')
      }

      window.location.assign(result.authorizationUrl)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong. Please try again.'
      )
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label
          htmlFor="fullName"
          className="mb-1 block text-sm font-medium text-slate-700"
        >
          Full name
        </label>
        <input
          id="fullName"
          name="fullName"
          type="text"
          autoComplete="name"
          required
          maxLength={150}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          placeholder="Enter your full name"
        />
      </div>

      <div>
        <label
          htmlFor="email"
          className="mb-1 block text-sm font-medium text-slate-700"
        >
          Email address
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          placeholder="you@example.com"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? 'Starting checkout…' : 'Continue to secure payment'}
      </button>

      <p className="text-xs leading-5 text-slate-500">
        You will be redirected to Paystack to complete payment.
        Your purchase will only be confirmed after the payment is verified.
      </p>
    </form>
  )
}
