import { createHash, randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDropboxConfig } from "@/lib/dropbox-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const { appKey, redirectUri } = getDropboxConfig();
    const state = randomBytes(24).toString("hex");
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");

    const authorizeUrl = new URL("https://www.dropbox.com/oauth2/authorize");
    authorizeUrl.search = new URLSearchParams({
      client_id: appKey,
      response_type: "code",
      token_access_type: "offline",
      redirect_uri: redirectUri,
      state,
      code_challenge: challenge,
      code_challenge_method: "S256",
    }).toString();

    const response = NextResponse.redirect(authorizeUrl);
    const cookieOptions = {
      httpOnly: true,
      secure: request.nextUrl.protocol === "https:",
      sameSite: "lax" as const,
      path: "/api/dropbox",
      maxAge: 10 * 60,
    };
    response.cookies.set("dropbox_oauth_state", state, cookieOptions);
    response.cookies.set("dropbox_pkce_verifier", verifier, cookieOptions);
    return response;
  } catch (error) {
    console.error("Dropbox OAuth start failed:", error);
    return NextResponse.json(
      { error: "تعذر بدء الاتصال بـ Dropbox. راجع إعدادات OAuth." },
      { status: 500 }
    );
  }
}
