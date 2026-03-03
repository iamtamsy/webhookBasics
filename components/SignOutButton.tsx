'use client'

import { useClerk } from '@clerk/nextjs'
import { useRouter } from 'next/navigation'
import React from 'react'

interface SignOutButtonProps {
  redirectUrl?: string
  className?: string
  children?: React.ReactNode
}

export default function SignOutButton({
  redirectUrl = '/sign-in',
  className,
  children,
}: SignOutButtonProps) {
  const { signOut } = useClerk()
  const router = useRouter()
  const [isLoading, setIsLoading] = React.useState(false)

  const handleSignOut = async () => {
    setIsLoading(true)
    try {
      await signOut()
      router.push(redirectUrl)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <button
      onClick={handleSignOut}
      disabled={isLoading}
      className={
        className ??
        'flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer'
      }
    >
      {children ?? (
        <>
          {isLoading ? (
            <svg
              className="w-4 h-4 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
              />
            </svg>
          ) : (
            <svg
              className="w-4 h-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h6a2 2 0 012 2v1"
              />
            </svg>
          )}
          {isLoading ? 'Signing out…' : 'Sign out'}
        </>
      )}
    </button>
  )
}