
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createSupabaseAuthBrowserClient } from '@/lib/supabase/auth-client'

export default function LogoutButton() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handleLogout() {
    setLoading(true)
    setError('')

    const supabase = createSupabaseAuthBrowserClient()
    const { error } = await supabase.auth.signOut()

    if (error) {
      setError('Unable to sign out. Please try again.')
      setLoading(false)
      return
    }

    router.replace('/admin/login')
    router.refresh()
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleLogout}
        disabled={loading}
        className="rounded-md bg-black px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
      >
        {loading ? 'Signing out…' : 'Sign out'}
      </button>

      {error && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
