
import { NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { supabaseServer } from '@/lib/supabase/server'


export async function POST(request: Request) {
  try {
    const body = await request.json()

    const fullName =
      typeof body.fullName === 'string' ? body.fullName.trim() : ''

    const email =
      typeof body.email === 'string'
        ? body.email.trim().toLowerCase()
        : ''

    const projectSlug =
      typeof body.projectSlug === 'string'
        ? body.projectSlug.trim()
        : ''

    if (
      !fullName ||
      fullName.length > 150 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      email.length > 254 ||
      !/^[a-z0-9-]+$/.test(projectSlug)
    ) {
      return NextResponse.json(
        { error: 'Enter a valid name, email and project.' },
        { status: 400 }
      )
    }

    const secretKey = process.env.PAYSTACK_SECRET_KEY
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL

    if (!secretKey || !siteUrl) {
      return NextResponse.json(
        { error: 'Payment configuration is incomplete.' },
        { status: 500 }
      )
    }

    const baseUrl = new URL(siteUrl)

    if (
      process.env.NODE_ENV === 'production' &&
      baseUrl.protocol !== 'https:'
    ) {
      return NextResponse.json(
        { error: 'The production site must use HTTPS.' },
        { status: 500 }
      )
    }

    const { data: project, error: projectError } =
      await supabaseServer
        .from('projects')
        .select('id, title, price_kobo')
        .eq('slug', projectSlug)
        .eq('is_published', true)
        .maybeSingle()

    if (projectError) {
      throw projectError
    }

    if (!project || project.price_kobo <= 0) {
      return NextResponse.json(
        { error: 'This project is unavailable for purchase.' },
        { status: 404 }
      )
    }

    // Find an existing customer by normalized email.
    const { data: existingCustomers, error: customerLookupError } =
      await supabaseServer
        .from('customers')
        .select('id')
        .ilike('email', email)
        .limit(1)

    if (customerLookupError) {
      throw customerLookupError
    }

    let customerId = existingCustomers?.[0]?.id

    if (!customerId) {
      const { data: customer, error: customerError } =
        await supabaseServer
          .from('customers')
          .insert({ full_name: fullName, email })
          .select('id')
          .single()

      if (customerError) {
        throw customerError
      }

      customerId = customer.id
    }

    // Do not charge someone again for an already completed purchase.
    const { data: existingPurchase, error: purchaseLookupError } =
      await supabaseServer
        .from('purchases')
        .select('id, status')
        .eq('customer_id', customerId)
        .eq('project_id', project.id)
        .maybeSingle()

    if (purchaseLookupError) {
      throw purchaseLookupError
    }

    if (existingPurchase?.status === 'completed') {
      return NextResponse.json(
        { error: 'This email already has a completed purchase for this project.' },
        { status: 409 }
      )
    }

    const reference = `APH_${randomUUID().replaceAll('-', '')}`
    const amountKobo = project.price_kobo

    // Save the pending payment before initializing Paystack.
    const { data: payment, error: paymentError } =
      await supabaseServer
        .from('payments')
        .insert({
          customer_id: customerId,
          reference,
          amount_kobo: amountKobo,
          currency: 'NGN',
          status: 'pending',
          provider: 'paystack',
        })
        .select('id')
        .single()

    if (paymentError) {
      throw paymentError
    }

    if (existingPurchase) {
      const { error: updatePurchaseError } =
        await supabaseServer
          .from('purchases')
          .update({
            payment_id: payment.id,
            amount_kobo: amountKobo,
            status: 'pending',
          })
          .eq('id', existingPurchase.id)

      if (updatePurchaseError) {
        throw updatePurchaseError
      }
    } else {
      const { error: insertPurchaseError } =
        await supabaseServer
          .from('purchases')
          .insert({
            customer_id: customerId,
            project_id: project.id,
            payment_id: payment.id,
            amount_kobo: amountKobo,
            status: 'pending',
          })

      if (insertPurchaseError) {
        throw insertPurchaseError
      }
    }

    const callbackUrl = new URL('/payment/verify', baseUrl).toString()

    const paystackResponse = await fetch(
      'https://api.paystack.co/transaction/initialize',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          amount: amountKobo,
          currency: 'NGN',
          reference,
          callback_url: callbackUrl,
          metadata: {
            project_id: project.id,
            payment_id: payment.id,
          },
        }),
        cache: 'no-store',
      }
    )

    const result = await paystackResponse.json()

    if (!paystackResponse.ok || !result.status) {
      await supabaseServer
        .from('payments')
        .update({ status: 'failed' })
        .eq('id', payment.id)

      return NextResponse.json(
        { error: 'Paystack could not initialize the transaction. Please try again.' },
        { status: 502 }
      )
    }

    return NextResponse.json({
      authorizationUrl: result.data.authorization_url,
    })
  } catch (error) {
    console.error('Checkout initialization failed:', error)

    return NextResponse.json(
      { error: 'We could not start checkout. Please try again.' },
      { status: 500 }
    )
  }
}
