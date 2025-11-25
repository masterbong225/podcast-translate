import { withAuth } from "next-auth/middleware"
import { NextResponse } from "next/server"

export default withAuth(
  function middleware(req) {
    // Ochrana admin routes
    if (req.nextUrl.pathname.startsWith('/admin')) {
      // TODO: Skontrolovať admin práva
      // if (!req.nextauth.token?.isAdmin) {
      //   return NextResponse.redirect(new URL('/dashboard', req.url))
      // }
    }

    return NextResponse.next()
  },
  {
    callbacks: {
      authorized: ({ token, req }) => {
        // Ochrana protected routes
        if (req.nextUrl.pathname.startsWith('/dashboard') ||
            req.nextUrl.pathname.startsWith('/projects') ||
            req.nextUrl.pathname.startsWith('/admin')) {
          return !!token
        }
        return true
      },
    },
  }
)

export const config = {
  matcher: ['/dashboard/:path*', '/projects/:path*', '/admin/:path*']
}

