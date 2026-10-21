
import Link from 'next/link'
import { supabaseServer } from '@/lib/supabase/server'

export default async function SectorsList() {
  const { data: sectors, error } = await supabaseServer
    .from('sectors')
    .select('id, name, slug, description')
    .order('name')

  if (error) {
    console.error('Failed to load sectors:', error.message)

    return (
      <p className="mt-6 text-red-600">
        We couldn't load the sectors. Please try again later.
      </p>
    )
  }

  if (!sectors || sectors.length === 0) {
    return (
      <p className="mt-6 text-slate-600">
        No research sectors are available yet.
      </p>
    )
  }

  return (
    <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {sectors.map((sector) => (
        <Link
          key={sector.id}
          href={`/sectors/${sector.slug}`}
          className="rounded-xl border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-blue-500 hover:shadow-lg"
        >
          <h3 className="text-lg font-bold text-slate-900">
            {sector.name}
          </h3>

          <p className="mt-3 leading-7 text-slate-600">
            {sector.description}
          </p>

          <span className="mt-6 inline-block font-semibold text-blue-700">
            Explore projects →
          </span>
        </Link>
      ))}
    </div>
  )
}
