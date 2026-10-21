
import { Suspense } from 'react'
import Link from 'next/link'
import { requireAdmin } from '@/lib/supabase/require-admin'
import ProjectsManager from './ProjectsManager'

async function ManageProjectsContent() {
  await requireAdmin()

  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-5xl">
        <Link
          href="/admin"
          className="text-sm text-gray-600 underline underline-offset-4"
        >
          ← Back to dashboard
        </Link>

        <header className="mb-8 mt-5">
          <h1 className="text-3xl font-bold">Manage Projects</h1>
          <p className="mt-2 text-gray-600">
            Create, update, and publish actuarial research projects.
          </p>
        </header>

        <ProjectsManager />
      </div>
    </main>
  )
}

export default function ManageProjectsPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading projects...</main>}>
      <ManageProjectsContent />
    </Suspense>
  )
}
