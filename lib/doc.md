# 🪝 Webhooks with Next.js, TypeScript, Clerk & Supabase

> A complete guide to syncing Clerk user events into a Supabase database using webhooks.

---

## Table of Contents

- [Overview](#overview)
- [How Webhooks Work](#how-webhooks-work)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [Environment Variables](#environment-variables)
- [Supabase Setup](#supabase-setup)
- [Clerk Setup](#clerk-setup)
- [Tunnel Setup (Local Development)](#tunnel-setup-local-development)
- [File Breakdown](#file-breakdown)
  - [lib/supabase.ts](#libsupabasets)
  - [middleware.ts](#middlewarets)
  - [app/api/webhooks/clerk/route.ts](#appapiwebhooksclerkreutets)
  - [app/layout.tsx](#applayouttsx)
  - [app/page.tsx](#apppagetsx)
- [Running the Project](#running-the-project)
- [Testing Webhooks](#testing-webhooks)
- [Common Mistakes & Fixes](#common-mistakes--fixes)
- [Key Concepts Summary](#key-concepts-summary)

---

## Overview

This project demonstrates how to use **webhooks** to keep your database in sync with your authentication provider. When a user signs up, updates their profile, or deletes their account in Clerk, Clerk automatically sends a POST request to your API route. Your app then verifies the request and syncs the data into Supabase.

```
[User signs up in Clerk]
        ↓
[Clerk fires POST → /api/webhooks/clerk]
        ↓
[svix verifies the signature]
        ↓
[Insert / Update / Delete row in Supabase profile table]
```

---

## How Webhooks Work

A webhook is an **event-driven HTTP POST request**. Instead of your app polling Clerk every few seconds asking "did anything change?", Clerk proactively notifies your app the moment something happens.

| Traditional Polling | Webhooks |
|---|---|
| Your app asks Clerk repeatedly | Clerk tells your app instantly |
| Wastes resources | Efficient and real-time |
| Delayed updates | Immediate updates |

### The Request Flow

1. User performs an action (e.g., signs up)
2. Clerk sends a `POST` request to your endpoint with event data
3. Clerk includes **svix signature headers** so you can verify it's genuine
4. Your app verifies the signature using the **Webhook Secret**
5. Your app processes the event and writes to Supabase
6. Your app returns `200 OK` so Clerk doesn't retry

---

## Tech Stack

| Technology | Purpose |
|---|---|
| **Next.js 15** (App Router) | Framework & API routes |
| **TypeScript** | Type safety |
| **Clerk** | Authentication & user management |
| **Supabase** | PostgreSQL database |
| **svix** | Webhook signature verification |
| **Cloudflare Tunnel** | Expose localhost for local development |

---

## Project Structure

```
my-app/
├── app/
│   ├── api/
│   │   └── webhooks/
│   │       └── clerk/
│   │           └── route.ts       # ← The webhook handler
│   ├── layout.tsx                 # ClerkProvider wrapper
│   └── page.tsx                   # UI to verify sync
├── lib/
│   └── supabase.ts                # Supabase admin client
├── middleware.ts                  # Clerk middleware
├── .env.local                     # Environment variables
└── package.json
```

---

## Prerequisites

- Node.js 18+
- A [Clerk](https://clerk.com) account
- A [Supabase](https://supabase.com) account
- [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/) for local development

---

## Installation

```bash
# Create a new Next.js app
npx create-next-app@latest my-app --typescript --app
cd my-app

# Install dependencies
npm install @clerk/nextjs @supabase/supabase-js svix
```

---

## Environment Variables

Create a `.env.local` file in the root of your project:

```env
# Clerk — from clerk.com → API Keys
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Clerk Webhook Secret — from clerk.com → Webhooks → your endpoint → Signing Secret
CLERK_WEBHOOK_SECRET=whsec_...

# Supabase — from supabase.com → Project Settings → API
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJ...
```

> ⚠️ **Always restart your dev server after editing `.env.local`** — Next.js does not hot-reload environment variables.

---

## Supabase Setup

### 1. Create the `profile` Table

Run the following SQL in your **Supabase SQL Editor** (Database → SQL Editor → New Query):

```sql
create table public.profile (
  id          text primary key,        -- Clerk user ID e.g. "user_abc123"
  email       text,
  first_name  text,
  last_name   text,
  image_url   text,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

-- Disable RLS for server-side service role access
alter table public.profile disable row level security;
```

### 2. Get Your API Keys

Go to **Supabase → Project Settings → API** and copy:

- `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
- `service_role` secret → `SUPABASE_SERVICE_ROLE_KEY`

> ⚠️ **Always use the `service_role` key on the server**, never the `anon` key. The service role key bypasses Row Level Security and is safe for trusted server-side operations only. Never expose it to the browser.

You can verify you have the right key by pasting it at [jwt.io](https://jwt.io) — the decoded payload should show `"role": "service_role"`.

---

## Clerk Setup

### 1. Get Your API Keys

Go to **Clerk Dashboard → API Keys** and copy:

- `Publishable Key` → `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`
- `Secret Key` → `CLERK_SECRET_KEY`

### 2. Register Your Webhook Endpoint

1. Go to **Clerk Dashboard → Configure → Webhooks**
2. Click **Add Endpoint**
3. Set the URL to your tunnel URL + `/api/webhooks/clerk`:
   ```
   https://your-tunnel-url.trycloudflare.com/api/webhooks/clerk
   ```
4. Subscribe to these events: ✅ `user.created` ✅ `user.updated` ✅ `user.deleted`
5. Click **Create**
6. Click the **eye icon** next to Signing Secret → copy it → paste into `CLERK_WEBHOOK_SECRET`

> ⚠️ **The most common mistake** is forgetting to add `/api/webhooks/clerk` at the end of the URL. The endpoint must be the full path, not just the domain.

---

## Tunnel Setup (Local Development)

Clerk cannot reach `localhost` directly, so you need to expose your local server to the internet using a tunnel.

### Using Cloudflare Tunnel

```bash
# Terminal 1 — run your Next.js app
npm run dev

# Terminal 2 — start the tunnel
npx cloudflared tunnel --url http://localhost:3000
```

Cloudflare will print a URL like:

```
+--------------------------------------------------------------------------------------------+
|  Your quick Tunnel has been created! Visit it at:                                          |
|  https://confident-garage-respect-demonstrate.trycloudflare.com                            |
+--------------------------------------------------------------------------------------------+
```

Use this URL when registering your webhook in Clerk.

> ⚠️ **The tunnel URL changes every time you restart `cloudflared`.** Always update your Clerk webhook endpoint URL and `CLERK_WEBHOOK_SECRET` when this happens, then restart your dev server.

---

## File Breakdown

### `lib/supabase.ts`

Creates a server-side Supabase admin client using the `service_role` key.

```ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

if (!supabaseUrl) throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL')
if (!supabaseServiceKey) throw new Error('Missing SUPABASE_SERVICE_ROLE_KEY')

export const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})
```

---

### `middleware.ts`

Protects routes using Clerk's middleware. Place this in the **root** of your project.

```ts
import { clerkMiddleware } from '@clerk/nextjs/server'

export default clerkMiddleware()

export const config = {
  matcher: ['/((?!_next|.*\\..*).*)'],
}
```

---

### `app/api/webhooks/clerk/route.ts`

The core of the project. This route receives, verifies, and handles all Clerk webhook events.

```ts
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

  // Step 1: Read svix headers (await is required in Next.js 15)
  const headerPayload = await headers()
  const svix_id        = headerPayload.get('svix-id')
  const svix_timestamp = headerPayload.get('svix-timestamp')
  const svix_signature = headerPayload.get('svix-signature')

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Missing svix headers', { status: 400 })
  }

  // Step 2: Read raw body as text (NOT req.json() — that breaks svix verification)
  const body = await req.text()

  // Step 3: Verify the signature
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

  // Step 4: Handle the event
  const { type, data } = event
  console.log(`✅ Verified event type: ${type}`)

  switch (type) {
    case 'user.created': {
      const { id, email_addresses, first_name, last_name, image_url } = data

      const { data: inserted, error } = await supabaseAdmin
        .from('profile')
        .insert({
          id,
          email:      email_addresses[0]?.email_address ?? null,
          first_name: first_name ?? null,
          last_name:  last_name  ?? null,
          image_url:  image_url  ?? null,
        })
        .select()

      if (error) {
        console.error('❌ Insert error:', JSON.stringify(error, null, 2))
        return new Response('DB insert error', { status: 500 })
      }

      console.log('✅ Profile created:', JSON.stringify(inserted, null, 2))
      break
    }

    case 'user.updated': {
      const { id, email_addresses, first_name, last_name, image_url } = data

      const { error } = await supabaseAdmin
        .from('profile')
        .update({
          email:      email_addresses[0]?.email_address ?? null,
          first_name: first_name ?? null,
          last_name:  last_name  ?? null,
          image_url:  image_url  ?? null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id)

      if (error) {
        console.error('❌ Update error:', JSON.stringify(error, null, 2))
        return new Response('DB update error', { status: 500 })
      }

      console.log(`✅ Profile updated: ${id}`)
      break
    }

    case 'user.deleted': {
      const { id } = data

      const { error } = await supabaseAdmin
        .from('profile')
        .delete()
        .eq('id', id)

      if (error) {
        console.error('❌ Delete error:', JSON.stringify(error, null, 2))
        return new Response('DB delete error', { status: 500 })
      }

      console.log(`✅ Profile deleted: ${id}`)
      break
    }

    default:
      console.log(`⚠️ Unhandled event type: ${type}`)
  }

  // Step 5: Always return 200 so Clerk doesn't retry
  return new Response('OK', { status: 200 })
}
```

---

### `app/layout.tsx`

Wraps the entire app in `ClerkProvider` to enable authentication everywhere.

```tsx
import { ClerkProvider } from '@clerk/nextjs'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'Webhook Demo',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <ClerkProvider>
      <html lang="en">
        <body>{children}</body>
      </html>
    </ClerkProvider>
  )
}
```

---

### `app/page.tsx`

Displays the signed-in user's Clerk data alongside what was synced into Supabase — lets you visually confirm the webhook is working.

```tsx
import { currentUser } from '@clerk/nextjs/server'
import { SignInButton, SignUpButton, UserButton } from '@clerk/nextjs'
import { supabaseAdmin } from '@/lib/supabase'

export default async function Home() {
  const clerkUser = await currentUser()

  const { data: dbProfile } = clerkUser
    ? await supabaseAdmin
        .from('profile')
        .select('*')
        .eq('id', clerkUser.id)
        .single()
    : { data: null }

  return (
    <main style={{ padding: '2rem', fontFamily: 'monospace' }}>
      <h1>Webhook Demo 🪝</h1>

      {clerkUser ? (
        <div>
          <UserButton />
          <h2>Clerk User:</h2>
          <pre style={{ background: '#f4f4f4', padding: '1rem', borderRadius: '8px' }}>
            {JSON.stringify({
              id:    clerkUser.id,
              email: clerkUser.emailAddresses[0]?.emailAddress,
            }, null, 2)}
          </pre>

          <h2>Supabase Profile:</h2>
          <pre style={{ background: '#f4f4f4', padding: '1rem', borderRadius: '8px' }}>
            {JSON.stringify(dbProfile, null, 2)}
          </pre>

          {!dbProfile && (
            <p style={{ color: 'red' }}>
              ⚠️ Not in Supabase yet — resend the webhook from Clerk dashboard.
            </p>
          )}
        </div>
      ) : (
        <div style={{ display: 'flex', gap: '1rem' }}>
          <SignInButton mode="modal"><button>Sign In</button></SignInButton>
          <SignUpButton mode="modal"><button>Sign Up</button></SignUpButton>
        </div>
      )}
    </main>
  )
}
```

---

## Running the Project

```bash
# Terminal 1 — start Next.js
npm run dev

# Terminal 2 — start Cloudflare tunnel
npx cloudflared tunnel --url http://localhost:3000
```

Then open `http://localhost:3000` in your browser.

---

## Testing Webhooks

1. Go to **Clerk Dashboard → Configure → Webhooks**
2. Click your endpoint
3. Go to the **Testing** tab
4. Select `user.created` from the dropdown
5. Click **Send**
6. Check your terminal for logs:
   ```
   🔔 Webhook hit!
   ✅ Verified event type: user.created
   📦 Inserting into profile: { id: 'user_xxx', ... }
   ✅ Profile created: [...]
   ```
7. Check **Supabase → Table Editor → profile** — a new row should appear

---

## Common Mistakes & Fixes

| Mistake | Fix |
|---|---|
| Forgot `/api/webhooks/clerk` at the end of the webhook URL | Always use the full path: `https://your-tunnel.com/api/webhooks/clerk` |
| Used `req.json()` instead of `req.text()` | `req.json()` corrupts the raw body — svix needs `req.text()` to verify the signature |
| Used `anon` key instead of `service_role` key | The `service_role` key is required for trusted server-side Supabase writes |
| `.env.local` changes not taking effect | Always restart `npm run dev` after editing `.env.local` |
| `headers()` not awaited | In Next.js 15, `headers()` is async — always `await headers()` |
| Tunnel URL changed after restart | Update the webhook URL in Clerk and the `CLERK_WEBHOOK_SECRET` every time the tunnel restarts |
| `Property 'get' does not exist on type 'Promise<ReadonlyHeaders>'` | Add `await` before `headers()` |

---

## Key Concepts Summary

| Concept | Why It Matters |
|---|---|
| **Webhook Secret + svix verify** | Cryptographically proves the request is genuinely from Clerk — never skip this |
| **`req.text()` not `req.json()`** | svix must verify the exact raw bytes — parsing to JSON and back changes the string |
| **svix headers** | Clerk attaches `svix-id`, `svix-timestamp`, `svix-signature` to every request |
| **Service Role Key** | Bypasses Supabase RLS for trusted server-side writes — never expose to the browser |
| **Return 200 quickly** | If you return an error status, Clerk will retry the webhook repeatedly |
| **Tunnel for local dev** | Exposes your `localhost` so Clerk can reach your machine during development |
| **Full webhook URL** | Must include the complete path `/api/webhooks/clerk`, not just the domain |