
import { NextResponse } from 'next/server'
import { createHash } from 'node:crypto'
import { supabaseServer } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const requestUrl = new URL(request.url)

  const accessToken = requestUrl.searchParams.get('access')
  const resourceId = requestUrl.searchParams.get('resourceId')

  // Validate the required inputs.
  if (
    !accessToken ||
    !/^[a-f0-9]{64}$/i.test(accessToken) ||
    !resourceId ||
    resourceId.length > 100
  ) {
    return NextResponse.json(
      { error: 'Missing or invalid download credentials.' },
      { status: 400 },
    )
  }

  try {
    // Hash the token. The original token is never stored in the database.
    const accessTokenHash = createHash('sha256')
      .update(accessToken)
      .digest('hex')

    // Find a completed purchase that owns this token.
    const { data: purchase, error: purchaseError } =
      await supabaseServer
        .from('purchases')
        .select('id, project_id, status')
        .eq('access_token_hash', accessTokenHash)
        .eq('status', 'completed')
        .maybeSingle()

    if (purchaseError) throw purchaseError

    if (!purchase) {
      return NextResponse.json(
        { error: 'Purchase not found or access is no longer valid.' },
        { status: 403 },
      )
    }

    // Only allow paid resources belonging to this purchased project.
    const { data: resource, error: resourceError } =
      await supabaseServer
        .from('resources')
        .select('id, project_id, title, file_path, is_preview')
        .eq('id', resourceId)
        .eq('project_id', purchase.project_id)
        .eq('is_preview', false)
        .maybeSingle()

    if (resourceError) throw resourceError

    if (!resource || !resource.file_path) {
      return NextResponse.json(
        { error: 'The paid resource was not found or has no uploaded file.' },
        { status: 404 },
      )
    }

    // Generate a short-lived link from the private bucket.
    const { data: signedFile, error: signedUrlError } =
      await supabaseServer.storage
        .from('research-resources')
        .createSignedUrl(resource.file_path, 60)

    if (signedUrlError) throw signedUrlError

    return NextResponse.json(
      {
        downloadUrl: signedFile.signedUrl,
        fileName: resource.title,
      },
      {
        headers: {
          'Cache-Control': 'no-store, private',
          'Referrer-Policy': 'no-referrer',
        },
      },
    )
  } catch (error) {
    console.error('Secure download failed:', error)

    return NextResponse.json(
      { error: 'We could not prepare your download. Please try again.' },
      { status: 500 },
    )
  }
}
