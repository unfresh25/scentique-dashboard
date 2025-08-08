import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    const isLoggedIn = request.cookies.get('isLoggedIn')?.value === 'true';
    
    if (!isLoggedIn) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }
    
    return NextResponse.json({
      id: '1',
      name: 'Administrador',
      email: process.env.AUTH_USERNAME || 'admin@example.com'
    });
    
  } catch (error) {
    console.error('Session verification error:', error);
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}