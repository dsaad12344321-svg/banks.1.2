import { NextRequest, NextResponse } from "next/server";
import { getDropboxConfig } from "@/lib/dropbox-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function redirectWithError(request: NextRequest, reason: string) {
  const url = new URL("/certificates-poster", request.url);
  url.searchParams.set("dropbox", "error");
  url.searchParams.set("reason", reason);
  const response = NextResponse.redirect(url);
  response.cookies.delete("dropbox_oauth_state");
  response.cookies.delete("dropbox_pkce_verifier");
  return response;
}

export async function GET(request: NextRequest) {
  const error = request.nextUrl.searchParams.get("error");
  if (error) return redirectWithError(request, "تم إلغاء التفويض أو رفضه.");

  const code = request.nextUrl.searchParams.get("code");
  const returnedState = request.nextUrl.searchParams.get("state");
  const savedState = request.cookies.get("dropbox_oauth_state")?.value;
  const verifier = request.cookies.get("dropbox_pkce_verifier")?.value;

  if (!code || !returnedState || !savedState || returnedState !== savedState || !verifier) {
    return redirectWithError(request, "تعذر التحقق من جلسة OAuth. حاول الاتصال مرة أخرى.");
  }

  try {
    const { appKey, redirectUri } = getDropboxConfig();
    const body = new URLSearchParams({
      code,
      grant_type: "authorization_code",
      client_id: appKey,
      redirect_uri: redirectUri,
      code_verifier: verifier,
    });

    const tokenResponse = await fetch("https://api.dropboxapi.com/oauth2/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body,
      cache: "no-store",
    });

    if (!tokenResponse.ok) {
      const details = await tokenResponse.text();
      console.error("Dropbox OAuth token exchange failed:", tokenResponse.status, details);
      return redirectWithError(request, "فشل إكمال التفويض لدى Dropbox.");
    }

    const tokens = (await tokenResponse.json()) as {
      refresh_token?: string;
      access_token?: string;
    };
    if (!tokens.refresh_token) {
      return redirectWithError(request, "لم يُرجع Dropbox رمز تحديث. أعد ربط التطبيق مع صلاحية offline.");
    }

    const url = new URL("/certificates-poster", request.url);
    url.searchParams.set("dropbox", "connected");
    const response = NextResponse.redirect(url);
    response.cookies.set("dropbox_refresh_token", tokens.refresh_token, {
      httpOnly: true,
      secure: request.nextUrl.protocol === "https:",
      sameSite: "lax",
      path: "/api/dropbox",
      maxAge: 60 * 60 * 24 * 365,
    });
    response.cookies.delete("dropbox_oauth_state");
    response.cookies.delete("dropbox_pkce_verifier");
    return response;
  } catch (error) {
    console.error("Dropbox OAuth callback failed:", error);
    return redirectWithError(request, "حدث خطأ أثناء إكمال الاتصال.");
  }
}
