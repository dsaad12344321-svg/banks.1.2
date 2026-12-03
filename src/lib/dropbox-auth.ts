import { NextRequest } from "next/server";

const DROPBOX_TOKEN_URL = "https://api.dropboxapi.com/oauth2/token";

export function getDropboxConfig() {
  const appKey = process.env.DROPBOX_APP_KEY;
  const redirectUri = process.env.DROPBOX_REDIRECT_URI;
  if (!appKey || !redirectUri) {
    throw new Error("Dropbox OAuth is not configured");
  }
  return { appKey, redirectUri };
}

export async function getDropboxAccessToken(request: NextRequest) {
  const refreshToken = request.cookies.get("dropbox_refresh_token")?.value;
  if (!refreshToken) return null;

  const { appKey } = getDropboxConfig();
  const body = new URLSearchParams({
    grant_type: "refresh_token",
    refresh_token: refreshToken,
    client_id: appKey,
  });

  const response = await fetch(DROPBOX_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
    cache: "no-store",
  });

  if (!response.ok) {
    const details = await response.text();
    console.error("Dropbox token refresh failed:", response.status, details);
    return null;
  }

  const payload = (await response.json()) as { access_token?: string };
  return payload.access_token ?? null;
}

export function isAllowedDropboxMedia(path: string) {
  return /\.(mp3|wav|m4a|aac|ogg|oga|flac|mp4|webm|mov|png|jpe?g|webp|gif)$/i.test(path);
}
