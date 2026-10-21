
'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'

type Sector = {
  id: string
  name: string
}

type Project = {
  id: string
  sector_id: string
  title: string
  slug: string
  short_description: string | null
  full_description: string | null
  research_problem: string | null
  objectives: string | null
  methodology: string | null
  data_requirements: string | null
  software_requirements: string | null
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  price_kobo: number
  is_published: boolean
  created_at: string
  sectors?: { id: string; name: string } | null
}

type ProjectForm = {
  title: string
  slug: string
  sector_id: string
  short_description: string
  full_description: string
  research_problem: string
  objectives: string
  methodology: string
  data_requirements: string
  software_requirements: string
  difficulty: 'beginner' | 'intermediate' | 'advanced'
  price_naira: string
  is_published: boolean
}

const emptyForm: ProjectForm = {
  title: '',
  slug: '',
  sector_id: '',
  short_description: '',
  full_description: '',
  research_problem: '',
  objectives: '',
  methodology: '',
  data_requirements: '',
  software_requirements: '',
  difficulty: 'beginner',
  price_naira: '',
  is_published: false,
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function formatNaira(kobo: number) {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(kobo / 100)
}

export default function ProjectsManager() {
  const [projects, setProjects] = useState<Project[]>([])
  const [sectors, setSectors] = useState<Sector[]>([])
  const [form, setForm] = useState<ProjectForm>(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const [projectsResponse, sectorsResponse] = await Promise.all([
        fetch('/api/admin/projects', { cache: 'no-store' }),
        fetch('/api/admin/sectors', { cache: 'no-store' }),
      ])

      const projectsResult = await projectsResponse.json()
      const sectorsResult = await sectorsResponse.json()

      if (!projectsResponse.ok) {
        throw new Error(projectsResult.error || 'Unable to load projects.')
      }

      if (!sectorsResponse.ok) {
        throw new Error(sectorsResult.error || 'Unable to load sectors.')
      }

      setProjects(projectsResult.projects ?? [])
      setSectors(sectorsResult.sectors ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load data.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadData()
  }, [loadData])

  function changeField<K extends keyof ProjectForm>(
    key: K,
    value: ProjectForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  function changeTitle(title: string) {
    setForm((current) => ({
      ...current,
      title,
      slug: editingId ? current.slug : slugify(title),
    }))
  }

  function startEditing(project: Project) {
    setEditingId(project.id)
    setForm({
      title: project.title,
      slug: project.slug,
      sector_id: project.sector_id,
      short_description: project.short_description ?? '',
      full_description: project.full_description ?? '',
      research_problem: project.research_problem ?? '',
      objectives: project.objectives ?? '',
      methodology: project.methodology ?? '',
      data_requirements: project.data_requirements ?? '',
      software_requirements: project.software_requirements ?? '',
      difficulty: project.difficulty,
      price_naira: String(project.price_kobo / 100),
      is_published: project.is_published,
    })
    setError('')
    setMessage('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function resetForm() {
    setEditingId(null)
    setForm({ ...emptyForm, sector_id: sectors[0]?.id ?? '' })
    setError('')
    setMessage('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setMessage('')

    const price = Number(form.price_naira)

    if (!Number.isSafeInteger(price) || price < 0) {
      setError('Enter a valid whole-number price in naira.')
      setSaving(false)
      return
    }

    try {
      const response = await fetch('/api/admin/projects', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          ...form,
          title: form.title.trim(),
          slug: form.slug.trim().toLowerCase(),
          price_naira: price,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to save project.')
      }

      setMessage(editingId ? 'Project updated successfully.' : 'Project created successfully.')
      resetForm()
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save project.')
    } finally {
      setSaving(false)
    }
  }

  async function togglePublished(project: Project) {
    setUpdatingId(project.id)
    setError('')
    setMessage('')

    try {
      const response = await fetch('/api/admin/projects', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: project.id,
          title: project.title,
          slug: project.slug,
          sector_id: project.sector_id,
          short_description: project.short_description ?? '',
          full_description: project.full_description ?? '',
          research_problem: project.research_problem ?? '',
          objectives: project.objectives ?? '',
          methodology: project.methodology ?? '',
          data_requirements: project.data_requirements ?? '',
          software_requirements: project.software_requirements ?? '',
          difficulty: project.difficulty,
          price_naira: project.price_kobo / 100,
          is_published: !project.is_published,
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to change publication status.')
      }

      setMessage(
        project.is_published
          ? 'Project unpublished.'
          : 'Project published and visible to students.',
      )
      await loadData()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update project.')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border bg-white p-6">
        <h2 className="text-xl font-semibold">
          {editingId ? 'Edit project' : 'Add a project'}
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Add research topics and the information students need before purchasing.
        </p>

        {sectors.length === 0 && !loading && (
          <p className="mt-4 rounded-md bg-amber-50 p-3 text-sm text-amber-900">
            Create a sector first before adding projects.
          </p>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="project-title" className="mb-1 block text-sm font-medium">
                Project title
              </label>
              <input
                id="project-title"
                required
                maxLength={200}
                value={form.title}
                onChange={(event) => changeTitle(event.target.value)}
                className="w-full rounded-md border px-3 py-2"
              />
            </div>

            <div>
              <label htmlFor="project-slug" className="mb-1 block text-sm font-medium">
                URL slug
              </label>
              <input
                id="project-slug"
                required
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                title="Use lowercase letters, numbers, and hyphens."
                value={form.slug}
                onChange={(event) => changeField('slug', event.target.value)}
                className="w-full rounded-md border px-3 py-2"
              />
            </div>

            <div>
              <label htmlFor="project-sector" className="mb-1 block text-sm font-medium">
                Sector
              </label>
              <select
                id="project-sector"
                required
                value={form.sector_id}
                onChange={(event) => changeField('sector_id', event.target.value)}
                className="w-full rounded-md border px-3 py-2"
              >
                <option value="">Select a sector</option>
                {sectors.map((sector) => (
                  <option key={sector.id} value={sector.id}>
                    {sector.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="project-price" className="mb-1 block text-sm font-medium">
                Price (₦ naira)
              </label>
              <input
                id="project-price"
                type="number"
                min="0"
                step="1"
                required
                value={form.price_naira}
                onChange={(event) => changeField('price_naira', event.target.value)}
                className="w-full rounded-md border px-3 py-2"
              />
            </div>

            <div>
              <label htmlFor="project-difficulty" className="mb-1 block text-sm font-medium">
                Difficulty
              </label>
              <select
                id="project-difficulty"
                value={form.difficulty}
                onChange={(event) =>
                  changeField(
                    'difficulty',
                    event.target.value as ProjectForm['difficulty'],
                  )
                }
                className="w-full rounded-md border px-3 py-2"
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <label className="flex items-center gap-3 self-end rounded-md border p-3">
              <input
                type="checkbox"
                checked={form.is_published}
                onChange={(event) => changeField('is_published', event.target.checked)}
              />
              <span className="text-sm font-medium">Publish project immediately</span>
            </label>
          </div>

          {(
            [
              ['short_description', 'Short description'],
              ['full_description', 'Full description'],
              ['research_problem', 'Research problem'],
              ['objectives', 'Research objectives'],
              ['methodology', 'Proposed methodology'],
              ['data_requirements', 'Data requirements'],
              ['software_requirements', 'Software requirements'],
            ] as const
          ).map(([key, label]) => (
            <div key={key}>
              <label htmlFor={key} className="mb-1 block text-sm font-medium">
                {label}
              </label>
              <textarea
                id={key}
                rows={key === 'short_description' ? 2 : 3}
                value={form[key]}
                onChange={(event) => changeField(key, event.target.value)}
                className="w-full rounded-md border px-3 py-2"
              />
            </div>
          ))}

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {message && <p role="status" className="text-sm text-green-700">{message}</p>}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving || sectors.length === 0}
              className="rounded-md bg-black px-5 py-2 text-white disabled:opacity-60"
            >
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create project'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-md border px-5 py-2"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-xl border bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold">Existing projects</h2>
            <p className="mt-1 text-sm text-gray-600">
              {projects.length} {projects.length === 1 ? 'project' : 'projects'} found
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="rounded-md border px-4 py-2 text-sm disabled:opacity-60"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="mt-5 text-gray-600">Loading projects…</p>
        ) : projects.length === 0 ? (
          <p className="mt-5 text-gray-600">No projects found.</p>
        ) : (
          <div className="mt-5 space-y-4">
            {projects.map((project) => (
              <article key={project.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{project.title}</h3>
                    <p className="mt-1 break-all text-sm text-gray-500">
                      /projects/{project.slug}
                    </p>
                    <p className="mt-2 text-sm text-gray-600">
                      Sector: {project.sectors?.name ?? 'Sector not found'}
                    </p>
                    <p className="mt-1 text-sm text-gray-600">
                      {formatNaira(project.price_kobo)} · {project.difficulty}
                    </p>
                    <p className="mt-2 text-sm">
                      Status:{' '}
                      <span className={project.is_published ? 'font-medium text-green-700' : 'font-medium text-amber-700'}>
                        {project.is_published ? 'Published' : 'Unpublished'}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(project)}
                      className="rounded-md border px-3 py-2 text-sm"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={updatingId === project.id}
                      onClick={() => void togglePublished(project)}
                      className="rounded-md border px-3 py-2 text-sm disabled:opacity-60"
                    >
                      {updatingId === project.id
                        ? 'Updating…'
                        : project.is_published
                          ? 'Unpublish'
                          : 'Publish'}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
