import { NextRequest, NextResponse } from "next/server";
import { getDropboxAccessToken, isAllowedDropboxMedia } from "@/lib/dropbox-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const accessToken = await getDropboxAccessToken(request);
    if (!accessToken) {
      return NextResponse.json({ connected: false, files: [], error: "يرجى ربط Dropbox أولًا." }, { status: 401 });
    }

    const cursor = request.nextUrl.searchParams.get("cursor");
    const endpoint = cursor
      ? "https://api.dropboxapi.com/2/files/list_folder/continue"
      : "https://api.dropboxapi.com/2/files/list_folder";
    const payload = cursor
      ? { cursor }
      : { path: "", recursive: true, include_deleted: false, include_non_downloadable_files: false, limit: 200 };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      cache: "no-store",
    });

    if (!response.ok) {
      const details = await response.text();
      console.error("Dropbox list folder failed:", response.status, details);
      return NextResponse.json({ error: "تعذر تحميل ملفات Dropbox." }, { status: 502 });
    }

    const result = (await response.json()) as {
      entries?: Array<{ ".tag"?: string; name?: string; path_display?: string; id?: string; size?: number; server_modified?: string }>;
      cursor?: string;
      has_more?: boolean;
    };

    const files = (result.entries ?? [])
      .filter((entry) => entry[".tag"] === "file" && entry.path_display && isAllowedDropboxMedia(entry.path_display))
      .map((entry) => ({
        id: entry.id,
        name: entry.name,
        path: entry.path_display,
        size: entry.size ?? 0,
        modified: entry.server_modified ?? null,
        kind: /\.(mp3|wav|m4a|aac|ogg|oga|flac)$/i.test(entry.path_display!) ? "audio" :
          /\.(mp4|webm|mov)$/i.test(entry.path_display!) ? "video" : "image",
      }));

    return NextResponse.json(
      { connected: true, files, cursor: result.cursor ?? null, hasMore: Boolean(result.has_more) },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Dropbox files endpoint failed:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء قراءة ملفات Dropbox." }, { status: 500 });
  }
}
