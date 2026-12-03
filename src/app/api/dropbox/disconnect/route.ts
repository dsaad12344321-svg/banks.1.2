import { NextResponse } from "next/server";

export async function POST() {
  const response = NextResponse.json({ connected: false });
  response.cookies.set("dropbox_refresh_token", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/dropbox",
    maxAge: 0,
  });
  return response;
}
