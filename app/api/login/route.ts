import { NextResponse } from "next/server";
import { cookies } from 'next/headers';

const loginAttempts = new Map();

export async function POST(req: Request) {
  try {
    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json({ 
        success: false, 
        message: "Usuario y contraseña son requeridos" 
      }, { status: 400 });
    }

    const clientIP = req.headers.get('x-forwarded-for') || 'unknown';
    const attempts = loginAttempts.get(clientIP) || { count: 0, lastAttempt: 0 };
    const now = Date.now();
    
    if (now - attempts.lastAttempt > 15 * 60 * 1000) {
      attempts.count = 0;
    }
    
    if (attempts.count >= 5) {
      return NextResponse.json({ 
        success: false, 
        message: "Demasiados intentos. Intenta de nuevo en 15 minutos." 
      }, { status: 429 });
    }

    const validUser = process.env.AUTH_USERNAME === username;
    const validPass = process.env.AUTH_PASSWORD === password;

    if (validUser && validPass) {
      loginAttempts.delete(clientIP);
      
      const response = NextResponse.json({ 
        success: true,
        user: {
          id: '1',
          name: 'Administrador',
          email: username
        }
      });

      response.cookies.set('isLoggedIn', 'true', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 60 * 60 * 24 * 7
      });

      return response;
    }

    loginAttempts.set(clientIP, {
      count: attempts.count + 1,
      lastAttempt: now
    });

    return NextResponse.json({ 
      success: false, 
      message: "Credenciales incorrectas" 
    }, { status: 401 });

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ 
      success: false, 
      message: "Error interno del servidor" 
    }, { status: 500 });
  }
}