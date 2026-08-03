import { NextResponse } from 'next/server'
import { calculateRoute } from '@/lib/roadGraph'

export async function POST(request: Request) {
  const body = await request.json()
  const target = String(body.target ?? '')
  const source = String(body.source ?? 'Central EMS')

  if (!target) {
    return NextResponse.json({ error: 'Target location is required' }, { status: 400 })
  }

  return NextResponse.json(calculateRoute(target, source))
}
