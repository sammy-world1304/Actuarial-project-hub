
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/supabase/require-admin'
import { supabaseServer } from '@/lib/supabase/server'


function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

function isAuthorizedRedirect(error: unknown) {
  // Next.js redirects are thrown internally. Let them propagate.
  return (
    typeof error === 'object' &&
    error !== null &&
    'digest' in error &&
    typeof error.digest === 'string' &&
    error.digest.startsWith('NEXT_REDIRECT')
  )
}

export async function GET() {
  try {
    await requireAdmin()

    const { data, error } = await supabaseServer
      .from('sectors')
      .select('id, name, slug, description, created_at')
      .order('name', { ascending: true })

    if (error) {
      console.error('Failed to load sectors:', error.message)
      return errorResponse('Unable to load sectors.', 500)
    }

    return NextResponse.json({ sectors: data ?? [] })
  } catch (error) {
    if (isAuthorizedRedirect(error)) throw error

    console.error('Admin sector authorization failed.')
    return errorResponse('You are not authorized to manage sectors.', 401)
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin()

    const body = await request.json()
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : ''
    const description =
      typeof body.description === 'string' ? body.description.trim() : ''

    if (!name || !slug) {
      return errorResponse('Sector name and slug are required.')
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return errorResponse('Slug must use lowercase letters, numbers, and single hyphens.')
    }

    const { data, error } = await supabaseServer
      .from('sectors')
      .insert({ name, slug, description: description || null })
      .select('id, name, slug, description, created_at')
      .single()

    if (error) {
      if (error.code === '23505') {
        return errorResponse('That slug is already in use.', 409)
      }

      console.error('Failed to create sector:', error.message)
      return errorResponse('Unable to create sector.', 500)
    }

    return NextResponse.json({ sector: data }, { status: 201 })
  } catch (error) {
    if (isAuthorizedRedirect(error)) throw error

    console.error('Admin sector creation failed.')
    return errorResponse('You are not authorized to manage sectors.', 401)
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin()

    const body = await request.json()
    const id = typeof body.id === 'string' ? body.id : ''
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : ''
    const description =
      typeof body.description === 'string' ? body.description.trim() : ''

    if (!id || !name || !slug) {
      return errorResponse('Sector ID, name, and slug are required.')
    }

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return errorResponse('Slug must use lowercase letters, numbers, and single hyphens.')
    }

    const { data, error } = await supabaseServer
      .from('sectors')
      .update({ name, slug, description: description || null })
      .eq('id', id)
      .select('id, name, slug, description, created_at')
      .maybeSingle()

    if (error) {
      if (error.code === '23505') {
        return errorResponse('That slug is already in use.', 409)
      }

      console.error('Failed to update sector:', error.message)
      return errorResponse('Unable to update sector.', 500)
    }

    if (!data) {
      return errorResponse('Sector not found.', 404)
    }

    return NextResponse.json({ sector: data })
  } catch (error) {
    if (isAuthorizedRedirect(error)) throw error

    console.error('Admin sector update failed.')
    return errorResponse('You are not authorized to manage sectors.', 401)
  }
}

export async function DELETE(request: Request) {
  try {
    await requireAdmin()

    const body = await request.json()
    const id = typeof body.id === 'string' ? body.id : ''

    if (!id) {
      return errorResponse('Sector ID is required.')
    }

    const { data: sector, error: lookupError } = await supabaseServer
      .from('sectors')
      .select('id')
      .eq('id', id)
      .maybeSingle()

    if (lookupError) {
      console.error('Failed to find sector:', lookupError.message)
      return errorResponse('Unable to check sector.', 500)
    }

    if (!sector) {
      return errorResponse('Sector not found.', 404)
    }

    const { count, error: projectsError } = await supabaseServer
      .from('projects')
      .select('id', { count: 'exact', head: true })
      .eq('sector_id', id)

    if (projectsError) {
      console.error('Failed to check sector projects:', projectsError.message)
      return errorResponse('Unable to check linked projects.', 500)
    }

    if ((count ?? 0) > 0) {
      return errorResponse(
        'This sector contains projects. Move or remove those projects before deleting the sector.',
        409,
      )
    }

    const { error: deleteError } = await supabaseServer
      .from('sectors')
      .delete()
      .eq('id', id)

    if (deleteError) {
      console.error('Failed to delete sector:', deleteError.message)
      return errorResponse('Unable to delete sector.', 500)
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    if (isAuthorizedRedirect(error)) throw error

    console.error('Admin sector deletion failed.')
    return errorResponse('You are not authorized to manage sectors.', 401)
  }
}
