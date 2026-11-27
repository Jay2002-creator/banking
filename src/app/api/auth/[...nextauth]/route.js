import { NextResponse } from 'next/server';
import { handlers } from '@/auth.js';

async function handleAuthRequest(handler, request, context) {
  try {
    return await handler(request, context);
  } catch (error) {
    console.error('[AUTH ROUTE] Unhandled auth handler error:', error);
    return NextResponse.json(
      { error: 'Authentication request failed' },
      { status: 500 }
    );
  }
}

export async function GET(request, context) {
  return handleAuthRequest(handlers.GET, request, context);
}

export async function POST(request, context) {
  return handleAuthRequest(handlers.POST, request, context);
}
