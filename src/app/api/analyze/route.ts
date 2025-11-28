// src/app/api/analyze/route.ts
import { NextResponse } from "next/server";

type AnalyzeRequest = { text: string };

type AnalyzeResult = {
  commitmentDetected: boolean;
  action?: string | null;
  deadline?: string | null;
  assignee?: string | null;
  followUpDraft?: string | null;
  reasoning?: string;
};

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const MODEL = process.env.OPENAI_MODEL ?? "gpt-4o-mini";

async function callOpenAI(prompt: string): Promise<string> {
  if (!OPENAI_API_KEY) throw new Error("NO_API_KEY");
  const resp = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${OPENAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: "You extract commitments from text. ALWAYS respond with ONLY a JSON object." },
        { role: "user", content: prompt },
      ],
      temperature: 0.1,
      max_tokens: 400,
    }),
  });

  // If API returned non-OK (rate limit, insufficient quota, etc.), return a sentinel string rather than throwing
  if (!resp.ok) {
    const text = await resp.text();
    // include status for debugging, but do not throw
    return `__OPENAI_ERROR__|${resp.status}|${text}`;
  }

  const data = await resp.json();
  return data?.choices?.[0]?.message?.content ?? "";
}

function fallbackHeuristic(text: string): AnalyzeResult {
  const lower = text.toLowerCase();
  const commitWords = ["i will", "i'll", "i shall", "will send", "get back", "follow up", "review"];
  const commitmentDetected = commitWords.some((w) => lower.includes(w));
  const actionMatch = text.match(/(send|review|follow up|get back|schedule|share)[^.]{0,70}/i);
  const deadlineMatch = text.match(/(tomorrow|next week|monday|tuesday|wednesday|thursday|friday|saturday|sunday|by \w+)/i);
  const assigneeMatch = text.match(/to ([A-Z][a-z]+)/);
  return {
    commitmentDetected,
    action: actionMatch ? actionMatch[0] : null,
    deadline: deadlineMatch ? deadlineMatch[0] : null,
    assignee: assigneeMatch ? assigneeMatch[1] : null,
    followUpDraft: commitmentDetected
      ? `Hi,\n\nFollowing up on ${actionMatch ? actionMatch[0] : "our discussion"}. Let me know if you need anything.\n\nBest,\n`
      : null,
    reasoning: "Used fallback heuristic (no valid LLM response).",
  };
}

export async function POST(req: Request) {
  try {
    const { text } = (await req.json()) as AnalyzeRequest;
    if (!text || text.trim().length < 3) {
      return NextResponse.json({ error: "No valid text provided" }, { status: 400 });
    }

    // If no key present, return fallback
    if (!OPENAI_API_KEY) {
      return NextResponse.json(fallbackHeuristic(text));
    }

    const prompt = `
Extract commitments from the following message. 
Return ONLY a JSON object with this structure:

{
  "commitmentDetected": boolean,
  "action": string | null,
  "deadline": string | null,
  "assignee": string | null,
  "followUpDraft": string | null,
  "reasoning": string
}

Message:
"""${text}"""
`;

    const raw = await callOpenAI(prompt);

    // If callOpenAI returned sentinel that indicates API error, fallback
    if (typeof raw === "string" && raw.startsWith("__OPENAI_ERROR__")) {
      console.warn("OpenAI API returned error, falling back. Details:", raw);
      return NextResponse.json(fallbackHeuristic(text));
    }

    // Otherwise try to parse JSON out of raw model output
    const jsonStart = raw.indexOf("{");
    if (jsonStart < 0) {
      // Model output malformed — fallback
      console.warn("Model did not return JSON; falling back. Raw:", raw);
      return NextResponse.json(fallbackHeuristic(text));
    }

    const jsonText = raw.slice(jsonStart);
    try {
      const parsed = JSON.parse(jsonText) as AnalyzeResult;
      return NextResponse.json(parsed);
    } catch (err) {
      console.warn("Failed to parse JSON from model, falling back. Error:", err);
      return NextResponse.json(fallbackHeuristic(text));
    }
  } catch (err: any) {
    console.error("Unexpected server error:", err);
    return NextResponse.json(fallbackHeuristic(String(err ?? "")), { status: 500 });
  }
}
