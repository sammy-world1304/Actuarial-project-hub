
import { NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { supabaseServer } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const url = new URL(request.url)
  const accessToken = url.searchParams.get('access')

  if (!accessToken || !/^[a-f0-9]{64}$/i.test(accessToken)) {
    return NextResponse.json(
      { error: 'Missing or invalid access token.' },
      { status: 400 },
    )
  }

  try {
    const tokenHash = createHash('sha256')
      .update(accessToken)
      .digest('hex')

    const { data: purchase, error: purchaseError } =
      await supabaseServer
        .from('purchases')
        .select('project_id')
        .eq('access_token_hash', tokenHash)
        .eq('status', 'completed')
        .maybeSingle()

    if (purchaseError) throw purchaseError

    if (!purchase) {
      return NextResponse.json(
        { error: 'Purchase not found or access is no longer valid.' },
        { status: 403 },
      )
    }

    const { data: resources, error: resourcesError } =
      await supabaseServer
        .from('resources')
        .select('id, title, description, resource_type')
        .eq('project_id', purchase.project_id)
        .eq('is_preview', false)
        .order('created_at', { ascending: true })

    if (resourcesError) throw resourcesError

    return NextResponse.json(
      { resources: resources ?? [] },
      {
        headers: {
          'Cache-Control': 'no-store, private',
          'Referrer-Policy': 'no-referrer',
        },
      },
    )
  } catch (error) {
    console.error('Purchased resources lookup failed:', error)

    return NextResponse.json(
      { error: 'Could not load your purchased resources.' },
      { status: 500 },
    )
  }
}
