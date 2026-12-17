export interface GrokJobAnalysis {
  summary: string;
  keyRequirements: string[];
  clearanceNote: string;
  sponsorshipNote: string;
  tailoringTips: string[];
}

export async function analyzeJobWithGrok(
  title: string,
  company: string,
  description: string,
  candidateSkills: string[] = []
): Promise<GrokJobAnalysis | null> {
  const apiKey = process.env.XAI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch("https://api.x.ai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "grok-2-latest",
        temperature: 0.2,
        messages: [
          {
            role: "system",
            content:
              "You are a UK recruitment intelligence AI. Return ONLY valid JSON with keys: summary (string), keyRequirements (string[]), clearanceNote (string), sponsorshipNote (string), tailoringTips (string[]). Never invent salary, clearance, or sponsorship if not stated in the JD.",
          },
          {
            role: "user",
            content: `Job: ${title} at ${company}\nCandidate Skills: ${candidateSkills.join(", ") || "Not provided"}\n\nJD:\n${description.slice(0, 4000)}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) return null;
    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content?.trim() || "";
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    if (!jsonMatch) return null;
    return JSON.parse(jsonMatch[0]) as GrokJobAnalysis;
  } catch {
    return null;
  }
}
