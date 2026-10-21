
'use client'

import { useCallback, useEffect, useState, type FormEvent } from 'react'

type Sector = {
  id: string
  name: string
  slug: string
  description: string | null
  created_at: string
}

const emptyForm = { name: '', slug: '', description: '' }

export default function SectorsManager() {
  const [sectors, setSectors] = useState<Sector[]>([])
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const loadSectors = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const response = await fetch('/api/admin/sectors', {
        cache: 'no-store',
      })
      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to load sectors.')
      }

      setSectors(result.sectors ?? [])
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load sectors.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadSectors()
  }, [loadSectors])

  function updateName(name: string) {
    setForm((current) => ({
      ...current,
      name,
      slug: editingId
        ? current.slug
        : name
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, ''),
    }))
  }

  function startEditing(sector: Sector) {
    setEditingId(sector.id)
    setForm({
      name: sector.name,
      slug: sector.slug,
      description: sector.description ?? '',
    })
    setMessage('')
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function cancelEditing() {
    setEditingId(null)
    setForm(emptyForm)
    setMessage('')
    setError('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setMessage('')
    setError('')

    try {
      const response = await fetch('/api/admin/sectors', {
        method: editingId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(editingId ? { id: editingId } : {}),
          name: form.name.trim(),
          slug: form.slug.trim().toLowerCase(),
          description: form.description.trim(),
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to save sector.')
      }

      setMessage(editingId ? 'Sector updated successfully.' : 'Sector created successfully.')
      setForm(emptyForm)
      setEditingId(null)
      await loadSectors()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save sector.')
    } finally {
      setSaving(false)
    }
  }

  async function deleteSector(sector: Sector) {
    const confirmed = window.confirm(
      `Delete "${sector.name}"? This cannot be undone. Sectors linked to projects cannot be deleted.`,
    )

    if (!confirmed) return

    setMessage('')
    setError('')

    try {
      const response = await fetch('/api/admin/sectors', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: sector.id }),
      })

      const result = await response.json()

      if (!response.ok) {
        throw new Error(result.error || 'Unable to delete sector.')
      }

      setMessage('Sector deleted successfully.')
      await loadSectors()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete sector.')
    }
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border bg-white p-6">
        <h2 className="text-xl font-semibold">
          {editingId ? 'Edit sector' : 'Add a sector'}
        </h2>
        <p className="mt-1 text-sm text-gray-600">
          Organize final-year research projects by actuarial subject area.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="sector-name" className="mb-1 block text-sm font-medium">
              Sector name
            </label>
            <input
              id="sector-name"
              required
              maxLength={150}
              value={form.name}
              onChange={(event) => updateName(event.target.value)}
              placeholder="e.g. Life Insurance Actuarial Modelling"
              className="w-full rounded-md border px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="sector-slug" className="mb-1 block text-sm font-medium">
              URL slug
            </label>
            <input
              id="sector-slug"
              required
              maxLength={150}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              title="Use lowercase letters, numbers, and hyphens."
              value={form.slug}
              onChange={(event) =>
                setForm((current) => ({ ...current, slug: event.target.value }))
              }
              placeholder="life-insurance-actuarial-modelling"
              className="w-full rounded-md border px-3 py-2"
            />
            <p className="mt-1 text-xs text-gray-500">
              Used in the sector page URL. Changing an existing slug may affect old links.
            </p>
          </div>

          <div>
            <label htmlFor="sector-description" className="mb-1 block text-sm font-medium">
              Description
            </label>
            <textarea
              id="sector-description"
              rows={3}
              maxLength={2000}
              value={form.description}
              onChange={(event) =>
                setForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
              placeholder="Briefly describe the research area."
              className="w-full rounded-md border px-3 py-2"
            />
          </div>

          {error && (
            <p role="alert" className="text-sm text-red-600">{error}</p>
          )}
          {message && (
            <p role="status" className="text-sm text-green-700">{message}</p>
          )}

          <div className="flex flex-wrap gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-black px-5 py-2 text-white disabled:opacity-60"
            >
              {saving ? 'Saving…' : editingId ? 'Save changes' : 'Create sector'}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={cancelEditing}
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
            <h2 className="text-xl font-semibold">Existing sectors</h2>
            <p className="mt-1 text-sm text-gray-600">
              {sectors.length} {sectors.length === 1 ? 'sector' : 'sectors'} found
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadSectors()}
            disabled={loading}
            className="rounded-md border px-4 py-2 text-sm disabled:opacity-60"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <p className="mt-6 text-gray-600">Loading sectors…</p>
        ) : sectors.length === 0 ? (
          <p className="mt-6 text-gray-600">No sectors found.</p>
        ) : (
          <div className="mt-5 space-y-4">
            {sectors.map((sector) => (
              <article key={sector.id} className="rounded-lg border p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <h3 className="font-semibold">{sector.name}</h3>
                    <p className="mt-1 break-all text-sm text-gray-500">
                      /sectors/{sector.slug}
                    </p>
                    {sector.description && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-gray-700">
                        {sector.description}
                      </p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => startEditing(sector)}
                      className="rounded-md border px-3 py-2 text-sm"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void deleteSector(sector)}
                      className="rounded-md border border-red-300 px-3 py-2 text-sm text-red-700"
                    >
                      Delete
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
