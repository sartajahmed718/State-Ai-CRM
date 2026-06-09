import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;
  
  // Define public paths that don't need auth checks
  const isPublicPath = path === '/login';
  
  // Read session cookie
  const session = request.cookies.get('crm_session')?.value;

  // Redirection rules
  if (!session && !isPublicPath) {
    // If not authenticated and visiting dashboard paths, redirect to login
    return NextResponse.redirect(new URL('/login', request.nextUrl));
  }

  if (session && isPublicPath) {
    // If authenticated and visiting login page, redirect to main application dashboard
    return NextResponse.redirect(new URL('/', request.nextUrl));
  }

  return NextResponse.next();
}

// Config to specify matching route paths (apply to dashboard and pages)
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public (public files like logos, icons)
     */
    '/((?!api|_next/static|_next/image|favicon.ico|public).*)',
  ],
};
