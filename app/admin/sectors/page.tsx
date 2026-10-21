
import { Suspense } from 'react'
import Link from 'next/link'
import { requireAdmin } from '@/lib/supabase/require-admin'
import SectorsManager from './sectorsManager'

async function ManageSectorsContent() {
  await requireAdmin()

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/admin"
          className="text-sm text-gray-600 underline underline-offset-4"
        >
          ← Back to dashboard
        </Link>

        <header className="mb-8 mt-5">
          <h1 className="text-3xl font-bold">Manage Sectors</h1>
          <p className="mt-2 text-gray-600">
            Create and maintain the research areas available on your platform.
          </p>
        </header>

        <SectorsManager />
      </div>
    </main>
  )
}

export default function ManageSectorsPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading sectors...</main>}>
      <ManageSectorsContent />
    </Suspense>
  )
}
