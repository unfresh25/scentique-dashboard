import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ success: true });
  
  response.cookies.set('isLoggedIn', '', {
    expires: new Date(0),
    path: '/',
    httpOnly: true
  });
  
  return response;
}