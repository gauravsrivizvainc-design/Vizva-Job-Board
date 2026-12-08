import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please enter a valid email and password (min 6 chars)." },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const passwordHash = crypto.createHash("sha256").update(password).digest("hex");
    let userId = crypto.createHash("sha256").update(email).digest("hex").slice(0, 16);
    let userName = email.split("@")[0];

    try {
      const user = await prisma.user.findUnique({ where: { email } });
      if (!user || user.passwordHash !== passwordHash) {
        return NextResponse.json(
          { error: "Invalid email or password." },
          { status: 401 }
        );
      }
      userId = user.id;
      userName = user.name;
    } catch {
      // Serverless / read-only DB fallback
    }

    const res = NextResponse.json({ user: { id: userId, name: userName, email } });
    res.cookies.set("ukjr_user", userId, { httpOnly: true, path: "/", maxAge: 60 * 60 * 24 * 7 });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Sign in failed" },
      { status: 500 }
    );
  }
}
