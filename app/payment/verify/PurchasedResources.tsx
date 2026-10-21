
'use client'

import { useEffect, useState } from 'react'

type PurchasedResource = {
  id: string
  title: string
  description: string | null
  resource_type: string
}

type Props = {
  accessToken: string
}

export default function PurchasedResources({ accessToken }: Props) {
  const [resources, setResources] = useState<PurchasedResource[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [downloadingId, setDownloadingId] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    async function loadResources() {
      try {
        const response = await fetch(
          `/api/resources/purchased?access=${encodeURIComponent(accessToken)}`,
          { cache: 'no-store' },
        )

        const result = await response.json()

        if (!response.ok) {
          throw new Error(result.error || 'Could not load your resources.')
        }

        if (!cancelled) {
          setResources(result.resources ?? [])
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : 'Could not load your purchased resources.',
          )
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadResources()

    return () => {
      cancelled = true
    }
  }, [accessToken])

  async function downloadResource(resourceId: string) {
    setDownloadingId(resourceId)
    setError('')

    try {
      const response = await fetch(
        `/api/resources/download?access=${encodeURIComponent(accessToken)}&resourceId=${encodeURIComponent(resourceId)}`,
        { cache: 'no-store' },
      )

      const result = await response.json()

      if (!response.ok || !result.downloadUrl) {
        throw new Error(result.error || 'Could not prepare your download.')
      }

      window.location.assign(result.downloadUrl)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Download failed. Please try again.',
      )
    } finally {
      setDownloadingId(null)
    }
  }

  if (loading) {
    return <p className="mt-6 text-slate-600">Loading your resources...</p>
  }

  return (
    <section className="mt-8 text-left">
      <h2 className="text-xl font-semibold text-slate-900">
        Your purchased resources
      </h2>

      {error && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      {resources.length === 0 && !error ? (
        <p className="mt-4 rounded-lg bg-slate-50 p-4 text-slate-600">
          Your payment is confirmed, but no downloadable resources are
          available for this project yet. Please check back later or contact
          support.
        </p>
      ) : (
        <div className="mt-4 space-y-4">
          {resources.map((resource) => (
            <article
              key={resource.id}
              className="rounded-lg border border-slate-200 p-4"
            >
              <h3 className="font-semibold text-slate-900">
                {resource.title}
              </h3>

              {resource.description && (
                <p className="mt-2 text-sm text-slate-600">
                  {resource.description}
                </p>
              )}

              <p className="mt-2 text-xs capitalize text-slate-500">
                {resource.resource_type.replaceAll('_', ' ')}
              </p>

              <button
                type="button"
                onClick={() => downloadResource(resource.id)}
                disabled={downloadingId !== null}
                className="mt-4 rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {downloadingId === resource.id
                  ? 'Preparing download...'
                  : 'Download resource'}
              </button>
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
