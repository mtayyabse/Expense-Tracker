import { NextRequest, NextResponse } from "next/server";

// Allows the Expo mobile app (and web app) to call the same backend API using
// the Supabase access token. Configure MOBILE_APP_ORIGIN in production if you
// want to restrict origins (comma-separated list).
const configured = process.env.MOBILE_APP_ORIGIN;
const allowedOrigins = configured
  ? configured.split(",").map((o) => o.trim()).filter(Boolean)
  : ["*"];

export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin");
  const allowOrigin =
    allowedOrigins.includes("*")
      ? "*"
      : origin && allowedOrigins.includes(origin)
      ? origin
      : allowedOrigins[0] ?? "*";

  const corsHeaders: Record<string, string> = {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, PUT, PATCH, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Authorization, Content-Type",
    "Access-Control-Max-Age": "86400",
  };

  if (request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204, headers: corsHeaders });
  }

  const response = NextResponse.next();
  for (const [key, value] of Object.entries(corsHeaders)) {
    response.headers.set(key, value);
  }
  return response;
}

export const config = {
  matcher: "/api/:path*",
};
