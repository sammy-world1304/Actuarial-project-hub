
import { NextResponse } from 'next/server'
import { createHash, createHmac } from 'node:crypto'
import { supabaseServer } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)
  const reference =
    requestUrl.searchParams.get('reference') ||
    requestUrl.searchParams.get('trxref')

  if (!reference || reference.length > 100) {
    return NextResponse.json(
      { error: 'Missing or invalid payment reference.' },
      { status: 400 },
    )
  }

  try {
    const secretKey = process.env.PAYSTACK_SECRET_KEY

    if (!secretKey) {
      throw new Error('Paystack secret key is not configured.')
    }

    const { data: payment, error: paymentError } =
      await supabaseServer
        .from('payments')
        .select('id, reference, amount_kobo, currency, status')
        .eq('reference', reference)
        .eq('provider', 'paystack')
        .maybeSingle()

    if (paymentError) throw paymentError

    if (!payment) {
      return NextResponse.json(
        { error: 'We could not find this payment.' },
        { status: 404 },
      )
    }

    const paystackResponse = await fetch(
      `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
      {
        headers: { Authorization: `Bearer ${secretKey}` },
        cache: 'no-store',
      },
    )

    const result = await paystackResponse.json()

    if (!paystackResponse.ok || !result.status || !result.data) {
      return NextResponse.json(
        { error: 'Paystack could not verify this payment yet.' },
        { status: 502 },
      )
    }

    const transaction = result.data

    const paymentMatches =
      transaction.reference === payment.reference &&
      transaction.status === 'success' &&
      transaction.amount === payment.amount_kobo &&
      transaction.currency === payment.currency

    if (!paymentMatches) {
      return NextResponse.json(
        {
          error:
            'This payment has not been confirmed. No purchase access was granted.',
        },
        { status: 409 },
      )
    }

    if (payment.status !== 'completed') {
      const { error: updatePaymentError } = await supabaseServer
        .from('payments')
        .update({
          status: 'completed',
          paid_at: transaction.paid_at || new Date().toISOString(),
        })
        .eq('id', payment.id)
        .neq('status', 'completed')

      if (updatePaymentError) throw updatePaymentError
    }

    const { data: purchase, error: purchaseError } =
      await supabaseServer
        .from('purchases')
        .select('id, status, access_token_hash')
        .eq('payment_id', payment.id)
        .maybeSingle()

    if (purchaseError) throw purchaseError

    if (!purchase) {
      throw new Error('The purchase record could not be found.')
    }

    if (
      purchase.status === 'refunded' ||
      purchase.status !== 'completed' &&
        purchase.status !== 'pending'
    ) {
      throw new Error('This purchase is not eligible for access.')
    }

        // Derive a stable access token for this purchase.
    // The secret must remain private and must not change between deployments.
    const tokenSecret = process.env.PURCHASE_ACCESS_TOKEN_SECRET

    if (!tokenSecret || tokenSecret.length < 64) {
      throw new Error('Purchase access token secret is missing or invalid.')
    }

    const accessToken = createHmac('sha256', tokenSecret)
      .update(`purchase:${purchase.id}`)
      .digest('hex')

    const accessTokenHash = createHash('sha256')
      .update(accessToken)
      .digest('hex')

    // Repeated verification derives the same token for the same purchase.
    // Store only its hash in the database.
        let accessIsReady =
      purchase.status === 'completed' &&
      purchase.access_token_hash === accessTokenHash

    if (!accessIsReady) {
      const { data: updatedPurchase, error: updatePurchaseError } =
        await supabaseServer
          .from('purchases')
          .update({
            status: 'completed',
            access_token_hash: accessTokenHash,
          })
          .eq('id', purchase.id)
          .eq('payment_id', payment.id)
          .select('id')
          .maybeSingle()

      if (updatePurchaseError) throw updatePurchaseError

      if (!updatedPurchase) {
        throw new Error('Could not issue purchase access.')
      }

      accessIsReady = true
    }

    if (!accessIsReady) {
      throw new Error('Purchase access could not be confirmed.')
    }

    const response = NextResponse.redirect(
      new URL(
        `/payment/verify?status=success&access=${accessToken}`,
        request.url,
      ),
    )

    response.headers.set('Cache-Control', 'no-store')
    response.headers.set('Referrer-Policy', 'no-referrer')

    return response
  } catch (error) {
    console.error('Payment verification failed:', error)

    return NextResponse.redirect(
      new URL('/payment/verify?status=error', request.url),
    )
  }
}
