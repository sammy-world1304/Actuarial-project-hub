
import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/supabase/require-admin'
import { supabaseServer } from '@/lib/supabase/server'

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status })
}

function isAuthorizedRedirect(error: unknown) {
  return (
    typeof error === 'object' &&
    error !== null &&
    'digest' in error &&
    typeof error.digest === 'string' &&
    error.digest.startsWith('NEXT_REDIRECT')
  )
}

function validateSlug(slug: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
}

function parseProject(body: Record<string, unknown>) {
  const name = typeof body.title === 'string' ? body.title.trim() : ''
  const slug = typeof body.slug === 'string' ? body.slug.trim().toLowerCase() : ''
  const sectorId = typeof body.sector_id === 'string' ? body.sector_id : ''
  const price = Number(body.price_naira)

  if (!name || !slug || !sectorId) {
    return { error: 'Project title, slug, and sector are required.' }
  }

  if (!validateSlug(slug)) {
    return { error: 'Slug must use lowercase letters, numbers, and hyphens.' }
  }

  if (!Number.isSafeInteger(price) || price < 0) {
    return { error: 'Enter a valid whole-number price in naira.' }
  }

  const optionalText = (value: unknown) =>
    typeof value === 'string' ? value.trim() : ''

  return {
    values: {
      title: name,
      slug,
      sector_id: sectorId,
      short_description: optionalText(body.short_description) || null,
      full_description: optionalText(body.full_description) || null,
      research_problem: optionalText(body.research_problem) || null,
      objectives: optionalText(body.objectives) || null,
      methodology: optionalText(body.methodology) || null,
      data_requirements: optionalText(body.data_requirements) || null,
      software_requirements: optionalText(body.software_requirements) || null,
      difficulty: body.difficulty,
      price_kobo: price * 100,
      is_published: body.is_published === true,
    },
  }
}

const allowedDifficulties = ['beginner', 'intermediate', 'advanced']

async function validateSector(sectorId: string) {
  const { data, error } = await supabaseServer
    .from('sectors')
    .select('id')
    .eq('id', sectorId)
    .maybeSingle()

  return !error && Boolean(data)
}

export async function GET() {
  try {
    await requireAdmin()

    const { data, error } = await supabaseServer
      .from('projects')
      .select(`
        id, sector_id, title, slug, short_description, full_description,
        research_problem, objectives, methodology, data_requirements,
        software_requirements, difficulty, price_kobo, is_published,
        created_at, updated_at,
        sectors ( id, name )
      `)
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Failed to load admin projects:', error.message)
      return errorResponse('Unable to load projects.', 500)
    }

    return NextResponse.json({ projects: data ?? [] })
  } catch (error) {
    if (isAuthorizedRedirect(error)) throw error
    return errorResponse('You are not authorized to manage projects.', 401)
  }
}

export async function POST(request: Request) {
  try {
    await requireAdmin()

    const body = await request.json()
    const parsed = parseProject(body)

   if ('error' in parsed) {
  return errorResponse(parsed.error ?? 'Invalid project details.')
}
    if (!allowedDifficulties.includes(String(parsed.values.difficulty))) {
      return errorResponse('Select a valid difficulty level.')
    }

    if (!(await validateSector(parsed.values.sector_id))) {
      return errorResponse('The selected sector does not exist.')
    }

    const { data, error } = await supabaseServer
      .from('projects')
      .insert(parsed.values)
      .select()
      .single()

    if (error) {
      if (error.code === '23505') return errorResponse('That project slug is already in use.', 409)
      console.error('Failed to create project:', error.message)
      return errorResponse('Unable to create project.', 500)
    }

    return NextResponse.json({ project: data }, { status: 201 })
  } catch (error) {
    if (isAuthorizedRedirect(error)) throw error
    return errorResponse('You are not authorized to create projects.', 401)
  }
}

export async function PATCH(request: Request) {
  try {
    await requireAdmin()

    const body = await request.json()
    const id = typeof body.id === 'string' ? body.id : ''

    if (!id) return errorResponse('Project ID is required.')

    const parsed = parseProject(body)
   if ('error' in parsed) {
   return errorResponse(parsed.error ?? 'Invalid project details.')
}

    if (!allowedDifficulties.includes(String(parsed.values.difficulty))) {
      return errorResponse('Select a valid difficulty level.')
    }

    if (!(await validateSector(parsed.values.sector_id))) {
      return errorResponse('The selected sector does not exist.')
    }

    const { data, error } = await supabaseServer
      .from('projects')
      .update(parsed.values)
      .eq('id', id)
      .select()
      .maybeSingle()

    if (error) {
      if (error.code === '23505') return errorResponse('That project slug is already in use.', 409)
      console.error('Failed to update project:', error.message)
      return errorResponse('Unable to update project.', 500)
    }

    if (!data) return errorResponse('Project not found.', 404)

    return NextResponse.json({ project: data })
  } catch (error) {
    if (isAuthorizedRedirect(error)) throw error
    return errorResponse('You are not authorized to update projects.', 401)
  }
}
