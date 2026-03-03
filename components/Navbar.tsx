'use client'

import { SignedIn, SignedOut } from '@clerk/nextjs'
import Link from 'next/link'
import SignOutButton from '@/components/SignOutButton'

export default function Navbar() {
  return (
    <header className="flex justify-between items-center px-6 py-4 h-16 border-b border-gray-200 bg-white shadow-sm">
      {/* Logo / Brand */}
      <Link
        href="/"
        className="text-lg font-semibold text-gray-900 hover:text-gray-700 transition-colors"
      >
        MyApp
      </Link>

      {/* Nav links + auth buttons */}
      <nav className="flex items-center gap-4">
        <SignedOut>
          <Link
            href="/sign-in"
            className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
          >
            Sign In
          </Link>
          <Link
            href="/sign-up"
            className="bg-[#6c47ff] text-white rounded-full font-medium text-sm h-10 px-5 flex items-center hover:bg-[#5a3ad9] transition-colors"
          >
            Sign Up
          </Link>
        </SignedOut>

        <SignedIn>
          <Link
            href="/profile"
            className="text-sm font-medium text-gray-600 hover:text-gray-900 transition-colors"
          >
            Profile
          </Link>
          <SignOutButton redirectUrl="/sign-in" />
        </SignedIn>
      </nav>
    </header>
  )
}