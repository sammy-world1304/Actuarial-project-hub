
import Link from 'next/link'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { supabase } from '../../../lib/supabase/client'

type Props = {
  params: Promise<{ slug: string }>
}

async function SectorContent({ params }: Props) {
  const { slug } = await params

  const { data: sector, error: sectorError } = await supabase
    .from('sectors')
    .select('id, name, slug, description')
    .eq('slug', slug)
    .maybeSingle()

  if (sectorError) {
    throw new Error(`Failed to load sector: ${sectorError.message}`)
  }

  if (!sector) {
    notFound()
  }

  const { data: projects, error: projectsError } = await supabase
    .from('projects')
    .select(
      'id, title, slug, short_description, difficulty, price_kobo'
    )
    .eq('sector_id', sector.id)
    .eq('is_published', true)
    .order('created_at', { ascending: false })

  if (projectsError) {
    throw new Error(`Failed to load projects: ${projectsError.message}`)
  }

  return (
    <>
      <Link
        href="/"
        className="mb-6 inline-block text-sm text-blue-700 hover:underline"
      >
        ← Back to all sectors
      </Link>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          {sector.name}
        </h1>

        {sector.description && (
          <p className="mt-3 max-w-3xl text-gray-600">
            {sector.description}
          </p>
        )}
      </div>

      <h2 className="mb-4 text-xl font-semibold text-gray-900">
        Available Research Projects
      </h2>

      {!projects || projects.length === 0 ? (
        <p className="rounded-lg border border-gray-200 bg-white p-6 text-gray-600">
          There are no published projects in this sector yet.
        </p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => (
            <article
              key={project.id}
              className="flex flex-col rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
            >
              <h3 className="text-lg font-semibold text-gray-900">
                {project.title}
              </h3>

              {project.short_description && (
                <p className="mt-3 flex-1 text-sm leading-6 text-gray-600">
                  {project.short_description}
                </p>
              )}

              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="text-sm capitalize text-gray-500">
                  {project.difficulty}
                </span>

                <span className="font-semibold text-gray-900">
                  ₦{(project.price_kobo / 100).toLocaleString('en-NG')}
                </span>
              </div>

              <Link
                href={`/projects/${project.slug}`}
                className="mt-5 inline-block rounded-lg bg-blue-700 px-4 py-3 text-center font-medium text-white hover:bg-blue-800"
              >
                View Project
              </Link>
            </article>
          ))}
        </div>
      )}
    </>
  )
}

export default function SectorPage({ params }: Props) {
  return (
    <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <Suspense
          fallback={
            <p className="py-10 text-gray-600">
              Loading sector and projects...
            </p>
          }
        >
          <SectorContent params={params} />
        </Suspense>
      </div>
    </main>
  )
}
