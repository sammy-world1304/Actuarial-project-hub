
import Link from 'next/link'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { supabase } from '../../../lib/supabase/client'

export const instant = false
async function SectorContent({ slug }: { slug: string }) {
  const { data: sector, error: sectorError } = await supabase
    .from('sectors')
    .select('*')
    .eq('slug', slug)
    .single()

  if (sectorError || !sector) {
    notFound()
  }

  const { data: projects, error: projectsError } = await supabase
    .from('projects')
    .select('*')
    .eq('sector_id', sector.id)
    .eq('is_published', true)
    .order('created_at', { ascending: false })

  const { data: resources, error: resourcesError } = await supabase
    .from('resources')
    .select('*')
    .eq('sector_id', sector.id)
    .eq('is_preview', true)
    .order('created_at', { ascending: true })

  if (projectsError) {
    console.error('Error fetching projects:', projectsError)
  }

  if (resourcesError) {
    console.error('Error fetching resources:', resourcesError)
  }

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <Link
          href="/sectors"
          className="mb-6 inline-block text-sm font-medium text-blue-700 hover:text-blue-900"
        >
          ← Back to Sectors
        </Link>

        <div className="mb-10">
          <h1 className="text-3xl font-bold text-gray-900">
            {sector.name}
          </h1>

          {sector.description && (
            <p className="mt-3 max-w-3xl text-base leading-7 text-gray-600">
              {sector.description}
            </p>
          )}
        </div>

        <section className="mb-12">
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
        </section>

        <section className="mb-12">
          <div className="mb-5">
            <h2 className="text-xl font-semibold text-gray-900">
              Sector Resource Library
            </h2>

            <p className="mt-2 text-sm text-gray-600">
              Explore learning materials and research resources for this sector.
            </p>
          </div>

          {!resources || resources.length === 0 ? (
            <p className="rounded-lg border border-gray-200 bg-white p-6 text-gray-600">
              Resources for this sector will be available soon.
            </p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {resources.map((resource) => (
                <article
                  key={resource.id}
                  className="flex flex-col rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                  <span className="mb-3 text-xs font-semibold uppercase tracking-wide text-blue-700">
                    {resource.resource_type.replace('_', ' ')}
                  </span>

                  <h3 className="text-base font-semibold text-gray-900">
                    {resource.title}
                  </h3>

                  {(resource.description || resource.preview_content) && (
                    <p className="mt-3 flex-1 text-sm leading-6 text-gray-600">
                      {resource.description || resource.preview_content}
                    </p>
                  )}

                  {resource.external_url && (
                    <a
                      href={resource.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-5 inline-block rounded-lg bg-blue-700 px-4 py-3 text-center text-sm font-medium text-white hover:bg-blue-800"
                    >
                      Access Resource
                    </a>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </main>
  )
}

export default async function SectorPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-gray-50 p-12">
          <p className="text-gray-600">Loading sector resources...</p>
        </main>
      }
    >
      <SectorContent slug={slug} />
    </Suspense>
  )
}
