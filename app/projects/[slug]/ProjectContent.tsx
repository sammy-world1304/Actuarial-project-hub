
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { supabase } from '../../../lib/supabase/client'
import CheckoutForm from './CheckoutForm'

export default async function ProjectContent({
  slug,
}: {
  slug: string
}) {
  const { data: project, error } = await supabase
    .from('projects')
    .select(`
      id,
      title,
      slug,
      short_description,
      full_description,
      research_problem,
      objectives,
      methodology,
      data_requirements,
      software_requirements,
      difficulty,
      price_kobo,
      sector_id
    `)
    .eq('slug', slug)
    .eq('is_published', true)
    .maybeSingle()

  if (error) {
    throw new Error('Unable to load this project.')
  }

  if (!project) {
    notFound()
  }

  const { data: sector } = await supabase
    .from('sectors')
    .select('name, slug')
    .eq('id', project.sector_id)
    .maybeSingle()

  // Get resources linked through the resource_projects junction table.
  const { data: resourceLinks, error: linksError } = await supabase
    .from('resource_projects')
    .select('resource_id')
    .eq('project_id', project.id)

  // Get resources linked directly through project_id.
  const { data: directResources, error: directResourcesError } =
    await supabase
      .from('resources')
      .select(
        'id, title, description, resource_type, external_url, preview_content, created_at'
      )
      .eq('project_id', project.id)
      .eq('is_preview', true)
      .order('created_at', { ascending: true })

  let linkedResources: typeof directResources = []

  if (resourceLinks && resourceLinks.length > 0) {
    const resourceIds = resourceLinks.map(
      (link) => link.resource_id
    )

    const { data, error: linkedResourcesError } = await supabase
      .from('resources')
      .select(
        'id, title, description, resource_type, external_url, preview_content, created_at'
      )
      .in('id', resourceIds)
      .eq('is_preview', true)
      .order('created_at', { ascending: true })

    if (linkedResourcesError) {
      console.error(
        'Error fetching linked resources:',
        linkedResourcesError
      )
    } else {
      linkedResources = data || []
    }
  }

  if (linksError) {
    console.error('Error fetching resource relationships:', linksError)
  }

  if (directResourcesError) {
    console.error('Error fetching direct resources:', directResourcesError)
  }

  // Combine both resource lists and remove duplicates.
  const resourceMap = new Map()

  for (const resource of directResources || []) {
    resourceMap.set(resource.id, resource)
  }

  for (const resource of linkedResources || []) {
    resourceMap.set(resource.id, resource)
  }

  const resources = Array.from(resourceMap.values()).sort(
    (a, b) =>
      new Date(a.created_at).getTime() -
      new Date(b.created_at).getTime()
  )

  const resourcesError = linksError || directResourcesError

  return (
    <>
      <div>
        {sector && (
          <Link
            href={`/sectors/${sector.slug}`}
            className="text-sm font-semibold text-blue-700 hover:underline"
          >
            ← Back to {sector.name}
          </Link>
        )}
      </div>

      <section className="mt-6 rounded-2xl border bg-white p-6 md:p-10">
        <p className="font-semibold capitalize text-blue-700">
          {project.difficulty} project
        </p>

        <h1 className="mt-3 text-3xl font-bold text-slate-900 md:text-4xl">
          {project.title}
        </h1>

        <p className="mt-5 text-lg leading-8 text-slate-600">
          {project.short_description}
        </p>

        <div className="mt-8 border-t pt-6">
          <p className="text-sm text-slate-500">
            Research resource pack
          </p>
          <p className="mt-1 text-3xl font-bold text-slate-900">
            ₦{(project.price_kobo / 100).toLocaleString('en-NG')}
          </p>
          <p className="mt-2 text-sm text-slate-500">
            Guidance and learning resources for developing your own research.
          </p>
        </div>
      </section>

      <section className="mt-8 space-y-6">
        <article className="rounded-xl border bg-white p-6">
          <h2 className="text-xl font-bold text-slate-900">
            About this project
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            {project.full_description}
          </p>
        </article>

        <article className="rounded-xl border bg-white p-6">
          <h2 className="text-xl font-bold text-slate-900">
            Research problem
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            {project.research_problem}
          </p>
        </article>

        <article className="rounded-xl border bg-white p-6">
          <h2 className="text-xl font-bold text-slate-900">
            Research objectives
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            {project.objectives}
          </p>
        </article>

        <article className="rounded-xl border bg-white p-6">
          <h2 className="text-xl font-bold text-slate-900">
            Suggested methodology
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            {project.methodology}
          </p>
        </article>

        <article className="rounded-xl border bg-white p-6">
          <h2 className="text-xl font-bold text-slate-900">
            Data requirements
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            {project.data_requirements}
          </p>
        </article>

        <article className="rounded-xl border bg-white p-6">
          <h2 className="text-xl font-bold text-slate-900">
            Suggested software
          </h2>
          <p className="mt-3 leading-7 text-slate-600">
            {project.software_requirements}
          </p>
        </article>
      </section>

      <section className="mt-8 rounded-xl border bg-white p-6">
        <h2 className="text-xl font-bold text-slate-900">
          Free resource previews
        </h2>

        <p className="mt-2 text-slate-600">
          Explore a sample resource before deciding whether to purchase.
        </p>

        {resourcesError ? (
          <p className="mt-4 text-red-600">
            We couldn't load the previews. Please try again later.
          </p>
        ) : resources.length > 0 ? (
          <div className="mt-5 space-y-4">
            {resources.map((resource) => (
              <article
                key={resource.id}
                className="rounded-lg border border-slate-200 p-4"
              >
                <p className="text-xs font-semibold uppercase text-blue-700">
                  Free preview · {resource.resource_type.replace('_', ' ')}
                </p>

                <h3 className="mt-2 font-bold text-slate-900">
                  {resource.title}
                </h3>

                <p className="mt-2 text-slate-600">
                  {resource.description}
                </p>

                {resource.preview_content && (
                  <div className="mt-4 whitespace-pre-wrap rounded-lg bg-slate-50 p-4 leading-7 text-slate-700">
                    {resource.preview_content}
                  </div>
                )}

                {resource.resource_type === 'external_link' &&
                  resource.external_url && (
                    <a
                      href={resource.external_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-block font-semibold text-blue-700 hover:underline"
                    >
                      Open resource →
                    </a>
                  )}
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 text-slate-600">
            No free previews are available for this project yet.
          </p>
        )}
      </section>

      <section className="mt-8 rounded-2xl bg-blue-50 p-6 md:p-8">
        <h2 className="text-2xl font-bold text-slate-900">
          Get the research resource pack
        </h2>

        <p className="mt-3 leading-7 text-slate-600">
          Explore research guidance and learning resources to help you develop
          your own project independently.
        </p>

        <div className="mt-5 rounded-xl bg-white p-5">
          <p className="text-sm text-slate-500">Price</p>

          <p className="mt-1 text-3xl font-bold text-slate-900">
            ₦{(project.price_kobo / 100).toLocaleString('en-NG')}
          </p>

          <CheckoutForm
            projectSlug={project.slug}
            priceKobo={project.price_kobo}
          />
        </div>
      </section>
    </>
  )
}
