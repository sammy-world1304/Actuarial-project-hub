
import Link from 'next/link'
import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import PurchasedResources from './PurchasedResources'

type VerifyPageProps = {
  searchParams: Promise<{
    reference?: string
    trxref?: string
    status?: string
    access?: string
  }>
}

async function VerifyContent({ searchParams }: VerifyPageProps) {
  const params = await searchParams

  if (params.status === 'success') {
    if (!params.access || !/^[a-f0-9]{64}$/i.test(params.access)) {
      return (
        <main className="min-h-screen bg-slate-50 px-6 py-16">
          <div className="mx-auto max-w-xl rounded-xl border bg-white p-8 text-center">
            <h1 className="text-2xl font-bold text-slate-900">
              Payment received
            </h1>
            <p className="mt-4 leading-7 text-slate-600">
              Your payment may have been completed, but the resource access
              link is missing or invalid. Please contact support before
              making another payment.
            </p>
            <Link
              href="/"
              className="mt-6 inline-block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white"
            >
              Return to homepage
            </Link>
          </div>
        </main>
      )
    }

    return (
      <main className="min-h-screen bg-slate-50 px-6 py-16">
        <div className="mx-auto max-w-xl rounded-xl border bg-white p-8">
          <div className="text-center">
            <div className="text-4xl" aria-hidden="true">✓</div>
            <h1 className="mt-3 text-2xl font-bold text-slate-900">
              Payment confirmed!
            </h1>
            <p className="mt-4 leading-7 text-slate-600">
              Thank you for your purchase. Your payment has been verified.
              You can access your purchased resources below.
            </p>
          </div>

          <PurchasedResources accessToken={params.access} />

          <div className="mt-8 text-center">
            <Link href="/" className="text-sm text-blue-700 hover:underline">
              Return to homepage
            </Link>
          </div>
        </div>
      </main>
    )
  }

  if (params.status === 'error') {
    return (
      <main className="min-h-screen bg-slate-50 px-6 py-16">
        <div className="mx-auto max-w-xl rounded-xl border bg-white p-8 text-center">
          <h1 className="text-2xl font-bold text-slate-900">
            Payment needs attention
          </h1>
          <p className="mt-4 leading-7 text-slate-600">
            We could not confirm your payment. If you were charged, please
            contact support before trying again.
          </p>
          <Link
            href="/"
            className="mt-6 inline-block rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white"
          >
            Return to homepage
          </Link>
        </div>
      </main>
    )
  }

  const reference = params.reference || params.trxref

  if (!reference) {
    return (
      <main className="min-h-screen px-6 py-16">
        <h1 className="text-2xl font-bold">Payment verification</h1>
        <p className="mt-4">No payment reference was provided.</p>
        <Link href="/" className="mt-6 inline-block text-blue-700">
          Return to homepage
        </Link>
      </main>
    )
  }

  redirect(
    `/api/payment/verify?reference=${encodeURIComponent(reference)}`,
  )
}

export default function VerifyPage(props: VerifyPageProps) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen px-6 py-16">
          Checking payment...
        </main>
      }
    >
      <VerifyContent searchParams={props.searchParams} />
    </Suspense>
  )
}
