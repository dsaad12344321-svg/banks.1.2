import { NextRequest, NextResponse } from "next/server";
import { getDropboxAccessToken } from "@/lib/dropbox-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const path = request.nextUrl.searchParams.get("path");
  if (!path || !path.startsWith("/")) {
    return NextResponse.json({ error: "مسار الملف غير صالح." }, { status: 400 });
  }

  try {
    const accessToken = await getDropboxAccessToken(request);
    if (!accessToken) {
      return NextResponse.json({ error: "يرجى ربط Dropbox أولًا." }, { status: 401 });
    }

    const response = await fetch("https://api.dropboxapi.com/2/files/get_temporary_link", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ path }),
      cache: "no-store",
    });

    if (!response.ok) {
      const details = await response.text();
      console.error("Dropbox temporary link failed:", response.status, details);
      return NextResponse.json({ error: "تعذر فتح الملف من Dropbox." }, { status: 502 });
    }

    const result = (await response.json()) as { link?: string };
    if (!result.link) {
      return NextResponse.json({ error: "لم يتم العثور على رابط للملف." }, { status: 502 });
    }

    return NextResponse.json({ url: result.link }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Dropbox link endpoint failed:", error);
    return NextResponse.json({ error: "حدث خطأ أثناء تجهيز الملف." }, { status: 500 });
  }
}
