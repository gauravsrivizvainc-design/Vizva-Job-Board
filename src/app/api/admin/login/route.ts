import { NextRequest, NextResponse } from "next/server";

const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "admin@vizvajobboard.co.uk";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "VizvaAdmin@2026!";

export async function POST(req: NextRequest) {
  try {
    const { email, password } = (await req.json()) as { email?: string; password?: string };
    if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
      return NextResponse.json({ error: "Invalid admin credentials." }, { status: 401 });
    }

    const res = NextResponse.json({ ok: true, admin: email });
    res.cookies.set("ukjr_admin", "authenticated", {
      httpOnly: true,
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
    return res;
  } catch {
    return NextResponse.json({ error: "Admin login failed" }, { status: 500 });
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set("ukjr_admin", "", { httpOnly: true, path: "/", maxAge: 0 });
  return res;
}
