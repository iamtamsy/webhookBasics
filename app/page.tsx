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
    <main style={{ padding: '2rem', fontFamily: 'monospace' }} >
      <h1>Webhook Demo 🪝</h1>

      {clerkUser ? (
        <div className='text-gray-900'>
          <UserButton />

          <h2>Clerk User:</h2>
          <pre style={{ background: '#f4f4f4', padding: '1rem', borderRadius: '8px' }}>
            {JSON.stringify(
              {
                id:    clerkUser.id,
                email: clerkUser.emailAddresses[0]?.emailAddress,
              },
              null,
              2
            )}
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
          <SignInButton mode="modal">
            <button>Sign In</button>
          </SignInButton>
          <SignUpButton mode="modal">
            <button>Sign Up</button>
          </SignUpButton>
        </div>
      )}
    </main>
  )
}