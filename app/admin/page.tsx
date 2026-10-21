
import { Suspense } from 'react'
import { requireAdmin } from '@/lib/supabase/require-admin'
import LogoutButton from './logoutbutton'

async function AdminDashboardContent() {
  const user = await requireAdmin()

  return (
    <main className="min-h-screen bg-gray-50 px-6 py-12">
      <div className="mx-auto max-w-4xl rounded-xl border bg-white p-8">
        <h1 className="text-3xl font-bold">
          Actuarial Project Hub
        </h1>

        <p className="mt-2 text-gray-600">Admin Dashboard</p>

        <div className="mt-8 rounded-lg bg-gray-50 p-4">
          <p className="text-sm text-gray-500">Signed in as</p>
          <p className="font-medium">{user.email}</p>
        </div>

        <p className="mt-6 text-gray-700">
          Your admin dashboard is ready for the next stage of development.
          We can add project, sector, resource, and purchase management here.

          <div className="mt-6">
           <LogoutButton />
            </div>

            <a
            href="/admin/sectors"
            className="mt-6 inline-block rounded-md border px-4 py-2 font-medium"
        >
           Manage Sectors
            </a>


            <a
            href="/admin/projects"
            className="mt-12 inline-block rounded-md border px-4 py-2 font-medium"
        >
            Manage projects
            </a>

        </p>
      </div>
    </main>
  )
}


export default function AdminDashboardPage() {
  return (
    <Suspense fallback={<main className="p-8">Loading admin dashboard...</main>}>
      <AdminDashboardContent />
    </Suspense>
  )
}
