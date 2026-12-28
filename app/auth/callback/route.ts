import { NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const rawNext = searchParams.get('next') ?? '/dashboard'
  const next =
    rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/dashboard'

  const forwardedHost = request.headers.get('x-forwarded-host')
  const isLocalEnv = process.env.NODE_ENV === 'development'
  const baseUrl =
    !isLocalEnv && forwardedHost ? `https://${forwardedHost}` : origin

  const cookiesToApply: Array<{
    name: string
    value: string
    options?: Parameters<Awaited<ReturnType<typeof cookies>>['set']>[2]
  }> = []

  if (code) {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(items) {
            items.forEach(({ name, value, options }) => {
              cookiesToApply.push({ name, value, options })
              try {
                cookieStore.set(name, value, options)
              } catch {
                // Gestione errore cookie in Server Components
              }
            })
          },
        },
      }
    )

    const { error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      const response = NextResponse.redirect(`${baseUrl}${next}`)
      cookiesToApply.forEach(({ name, value, options }) => {
        response.cookies.set(name, value, options)
      })
      return response
    }
  }

  const errorResponse = NextResponse.redirect(
    `${baseUrl}/login?error=auth-callback-failed`
  )
  cookiesToApply.forEach(({ name, value, options }) => {
    errorResponse.cookies.set(name, value, options)
  })
  return errorResponse
}