import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  const publicRoutes = ['/login', '/api/login']
  
  if (publicRoutes.some(route => pathname.startsWith(route))) {
    return NextResponse.next()
  }
  
  const isLoggedIn = request.cookies.get('isLoggedIn')?.value === 'true'
  
  if (!isLoggedIn && pathname !== '/') {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  
  if (pathname === '/' && !isLoggedIn) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  
  if (pathname === '/login' && isLoggedIn) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }
  
  return NextResponse.next()
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
}