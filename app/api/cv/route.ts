import { NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { db, kinds, type Item, type Profile } from '@/lib/data'
import { buildCvPdf } from '@/lib/cv-pdf'
import { sameOrigin } from '@/lib/same-origin'

export const runtime = 'nodejs'
const sections = ['contact', 'summary', ...kinds] as const
const requestSchema = z.object({ sections: z.array(z.enum(sections)).max(7), selected: z.array(z.uuid()).max(200), summary: z.string().max(2000), tagline: z.string().max(120).default(''), overrides: z.record(z.string(), z.string().max(3000)), photo: z.boolean() })
const noStore = { 'Cache-Control': 'private, no-store' }

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  const supabase = await db()
  const { data: { user } } = await supabase.auth.getUser()
  const { data: level } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel()
  if (!user || user.id !== process.env.OWNER_USER_ID || level?.currentLevel !== 'aal2') return NextResponse.json({ error: 'Forbidden' }, { status: 403, headers: noStore })
  const parsed = requestSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: 'Invalid CV selection' }, { status: 400, headers: noStore })
  const { data: profileRow } = await supabase.from('site_profile').select('*').maybeSingle()
  const profile = profileRow as Profile | null
  const { data: details, error: detailsError } = await supabase.from('owner_details').select('address,phone,email,linkedin_url,portfolio_url,reference_text').maybeSingle()
  if (detailsError) return NextResponse.json({ error: 'Could not load CV details' }, { status: 500, headers: noStore })
  const { data: items, error } = await supabase.from('content_items').select('*').is('deleted_at', null).order('sort_order')
  if (error) return NextResponse.json({ error: 'Could not load content' }, { status: 500, headers: noStore })
  const { sections: order, selected, summary, tagline, overrides, photo } = parsed.data

  let photoPng: Buffer | null = null
  if (photo && profile?.photo_path) {
    const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
    const { data: image } = await admin.storage.from('profile').download(profile.photo_path)
    if (image) photoPng = await (await import('sharp')).default(Buffer.from(await image.arrayBuffer())).png().toBuffer()
  }

  const bytes = await buildCvPdf({ profile, details, items: ((items || []) as Item[]).filter(item => selected.includes(item.id)), order, summary, tagline, overrides, photoPng })
  const name = String(profile?.display_name || 'Portfolio')
  const filename = `${name.replace(/[^a-z0-9-]+/gi, '-').replace(/^-|-$/g, '') || 'Portfolio'}-CV.pdf`
  return new Response(Buffer.from(bytes), { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': `attachment; filename="${filename}"`, ...noStore, 'X-Content-Type-Options': 'nosniff' } })
}
