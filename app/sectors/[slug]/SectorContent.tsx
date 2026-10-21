import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabase } from '../../../lib/supabase/client'

type Props = {
  slug: string
}

export default async function SectorContent({ slug }: Props) {
  const { data: sector, error: sectorError } = await supabase
    .from('sectors')
    .select('id, name, description')
    .eq('slug', slug)
    .maybeSingle()

  if (sectorError) {
    throw new Error('Unable to load this research sector.')
  }

  if (!sector) {
    notFound()
  }

  const { data: projects, error: projectsError } = await supabase
    .from('projects')
    .select('id, title, slug, short_description, difficulty, price_kobo')
    .eq('sector_id', sector.id)
    .eq('is_published', true)
    .order('title')

  return (
    <>
      <p className="font-semibold text-blue-700">RESEARCH SECTOR</p>

      <h1 className="mt-3 text-3xl font-bold text-slate-900 md:text-4xl">
        {sector.name}
      </h1>

      <p className="mt-4 max-w-3xl leading-7 text-slate-600">
        {sector.description}
      </p>

      <h2 className="mt-12 text-2xl font-bold text-slate-900">
        Available project topics
      </h2>

      {projectsError ? (
        <p className="mt-5 text-red-600">
          We couldn't load the project topics. Please try again.
        </p>
      ) : projects && projects.length > 0 ? (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {projects.map((project) => (
            <article
              key={project.id}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <p className="text-sm font-medium capitalize text-blue-700">
                {project.difficulty}
              </p>

              <h3 className="mt-3 text-xl font-bold text-slate-900">
                {project.title}
              </h3>

              <p className="mt-3 leading-7 text-slate-600">
                {project.short_description}
              </p>

              <p className="mt-5 text-lg font-bold text-slate-900">
                ₦{(project.price_kobo / 100).toLocaleString('en-NG')}
              </p>

              <Link
                href={`/projects/${project.slug}`}
                className="mt-5 inline-block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
              >
                View project details
              </Link>
            </article>
          ))}
        </div>
      ) : (
        <p className="mt-5 text-slate-600">
          No published project topics are available in this sector yet.
        </p>
      )}
    </>
  )
}