import { createServerClient } from '@supabase/ssr'
import { NextResponse, type NextRequest } from 'next/server'

export async function proxy(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const { data: { user } } = await supabase.auth.getUser()
  const { pathname } = request.nextUrl

  const isOwnerPath = pathname.startsWith('/owner')
  const isAdminPath = pathname.startsWith('/admin')
  const needsRoleCheck = isOwnerPath || isAdminPath || pathname === '/login'

  if ((isOwnerPath || isAdminPath) && !user) {
    return NextResponse.redirect(new URL('/login', request.url))
  }

  if (user && needsRoleCheck) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, companies(is_active)')
      .eq('id', user.id)
      .maybeSingle()

    const role = profile?.role as 'owner' | 'admin' | undefined

    if (pathname === '/login') {
      const destination = role === 'owner' ? '/owner/dashboard' : '/admin/dashboard'
      return NextResponse.redirect(new URL(destination, request.url))
    }

    if (isOwnerPath && role !== 'owner') {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    if (isAdminPath && role !== 'admin') {
      return NextResponse.redirect(new URL('/login', request.url))
    }

    if (isAdminPath && role === 'admin') {
      const company = profile?.companies as unknown as { is_active: boolean } | null
      if (company && !company.is_active) {
        await supabase.auth.signOut()
        return NextResponse.redirect(new URL('/login?suspended=1', request.url))
      }
    }
  }

  return supabaseResponse
}

export const config = {
  matcher: ['/admin/:path*', '/owner/:path*', '/login'],
}
