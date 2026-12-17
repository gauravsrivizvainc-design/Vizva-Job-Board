import { NextRequest, NextResponse } from "next/server";
import { analyzeJobWithGrok } from "@/lib/intelligence/grok-ai";

export async function POST(req: NextRequest) {
  try {
    const { title, company, description, candidateSkills } = (await req.json()) as {
      title?: string;
      company?: string;
      description?: string;
      candidateSkills?: string[];
    };

    if (!title || !description) {
      return NextResponse.json({ error: "title and description are required" }, { status: 400 });
    }

    const analysis = await analyzeJobWithGrok(
      title,
      company || "UK Employer",
      description,
      candidateSkills || []
    );

    if (!analysis) {
      return NextResponse.json(
        { error: "Grok AI analysis unavailable (check XAI_API_KEY)" },
        { status: 503 }
      );
    }

    return NextResponse.json({ analysis });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Analysis failed" },
      { status: 500 }
    );
  }
}
