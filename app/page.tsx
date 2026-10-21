import Link from 'next/link'
import { Suspense } from 'react'
import SectorsList from './SectorsList'

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Link href="/" className="text-xl font-bold text-slate-900">
            Actuarial Project Hub
          </Link>
          <span className="text-sm text-slate-600">A Research Guide</span>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-16">
        <p className="mb-3 font-semibold text-blue-700">
          YOUR FINAL-YEAR PROJECT STARTS HERE
        </p>

        <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">
          Find an actuarial science research topic worth exploring.
        </h1>

        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
          Explore research areas, discover project ideas, and find resources
          to guide your final-year research journey.
        </p>

        <h2 className="mt-14 text-2xl font-bold text-slate-900">
          Explore research sectors
        </h2>

        <p className="mt-2 text-slate-600">
          Choose an area of actuarial science that interests you.
        </p>

        <Suspense fallback={<p className="mt-6 text-slate-600">Loading research sectors...</p>}>
          <SectorsList />
        </Suspense>
      </section>

      <footer className="border-t bg-white">
        <div className="mx-auto max-w-6xl px-6 py-6 text-sm text-slate-500">
          Actuarial Project Hub · A research guide for final year students
        </div>
      </footer>
    </main>
  )
}