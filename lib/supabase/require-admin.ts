
import 'server-only'

import { redirect } from 'next/navigation'
import { createSupabaseAuthServerClient } from '@/lib/supabase/auth-server'

export async function requireAdmin() {
  const supabase = await createSupabaseAuthServerClient()

  // Validate the user with Supabase, not just the session cookie.
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error || !user) {
    redirect('/admin/login')
  }

  const allowedEmails = (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)

  const userEmail = user.email?.trim().toLowerCase()

  if (!userEmail || !allowedEmails.includes(userEmail)) {
    redirect('/')
  }

  return user
}
