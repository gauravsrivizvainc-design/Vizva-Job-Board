import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  headline: z.string().optional(),
  location: z.string().optional(),
  rightToWorkStatus: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill in all required fields (password min 6 chars)." },
        { status: 400 }
      );
    }

    const { name, email, password, headline, location, rightToWorkStatus } = parsed.data;
    const passwordHash = crypto.createHash("sha256").update(password).digest("hex");

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "An account with this email already exists." },
        { status: 409 }
      );
    }

    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        profile: {
          create: {
            headline: headline || "UK Tech & Data Professional",
            location: location || "London, UK",
            rightToWorkStatus: rightToWorkStatus || "UK Citizen",
            clearanceHeld: "None",
          },
        },
        preferences: {
          create: {
            weightSkills: 40,
            weightExperience: 25,
            weightIndustry: 15,
            weightEducation: 10,
            weightLocation: 10,
          },
        },
      },
    });

    const res = NextResponse.json({ user: { id: user.id, name: user.name, email: user.email } }, { status: 201 });
    res.cookies.set("ukjr_user", user.id, { httpOnly: true, path: "/", maxAge: 60 * 60 * 24 * 7 });
    return res;
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Registration failed" },
      { status: 500 }
    );
  }
}
