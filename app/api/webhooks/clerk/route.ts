import { Webhook } from 'svix'
import { headers } from 'next/headers'
import { WebhookEvent } from '@clerk/nextjs/server'
import { supabaseAdmin } from '@/lib/supabase'

export async function POST(req: Request) {
  console.log('🔔 Webhook hit!')

  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET
  if (!WEBHOOK_SECRET) {
    console.error('❌ Missing CLERK_WEBHOOK_SECRET')
    return new Response('Missing CLERK_WEBHOOK_SECRET', { status: 500 })
  }

  const headerPayload = await headers()
  const svix_id        = headerPayload.get('svix-id')
  const svix_timestamp = headerPayload.get('svix-timestamp')
  const svix_signature = headerPayload.get('svix-signature')

  if (!svix_id || !svix_timestamp || !svix_signature) {
    console.error('❌ Missing svix headers')
    return new Response('Missing svix headers', { status: 400 })
  }

  const body = await req.text()

  const wh = new Webhook(WEBHOOK_SECRET)
  let event: WebhookEvent

  try {
    event = wh.verify(body, {
      'svix-id':        svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as WebhookEvent
  } catch (err) {
    console.error('❌ Webhook verification failed:', err)
    return new Response('Invalid signature', { status: 400 })
  }

  const { type, data } = event
  console.log(`✅ Verified event type: ${type}`)

  switch (type) {
    case 'user.created': {
      const { id, email_addresses, first_name, last_name, image_url } = data

      const insertPayload = {
        id,
        email:      email_addresses[0]?.email_address ?? null,
        first_name: first_name ?? null,
        last_name:  last_name  ?? null,
        image_url:  image_url  ?? null,
      }

      console.log('📦 Inserting into profile:', insertPayload)

      const { data: inserted, error } = await supabaseAdmin
        .from('profile')
        .insert(insertPayload)
        .select()

      if (error) {
        console.error('❌ Supabase insert error:', JSON.stringify(error, null, 2))
        return new Response('DB insert error', { status: 500 })
      }

      console.log('✅ Profile created:', JSON.stringify(inserted, null, 2))
      break
    }

    case 'user.updated': {
      const { id, email_addresses, first_name, last_name, image_url } = data

      const updatePayload = {
        email:      email_addresses[0]?.email_address ?? null,
        first_name: first_name ?? null,
        last_name:  last_name  ?? null,
        image_url:  image_url  ?? null,
        updated_at: new Date().toISOString(),
      }

      console.log('📦 Updating profile:', id, updatePayload)

      const { data: updated, error } = await supabaseAdmin
        .from('profile')
        .update(updatePayload)
        .eq('id', id)
        .select()

      if (error) {
        console.error('❌ Supabase update error:', JSON.stringify(error, null, 2))
        return new Response('DB update error', { status: 500 })
      }

      console.log('✅ Profile updated:', JSON.stringify(updated, null, 2))
      break
    }

    case 'user.deleted': {
      const { id } = data

      console.log('📦 Deleting profile:', id)

      const { error } = await supabaseAdmin
        .from('profile')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('❌ Supabase delete error:', JSON.stringify(error, null, 2))
        return new Response('DB delete error', { status: 500 })
      }

      console.log('✅ Profile deleted:', id)
      break
    }

    default:
      console.log(`⚠️ Unhandled event type: ${type}`)
  }

  return new Response('OK', { status: 200 })
}