import { NextResponse } from "next/server";
import { prisma, LOCAL_USER_ID } from "@/lib/db";

export async function POST(req: Request) {
  try {
    const { documentId, question, context, history } = await req.json();

    if (!documentId || !question) {
      return NextResponse.json({ error: "Document ID and question required." }, { status: 400 });
    }

    // Read user settings for API key
    const user = await prisma.user.findUnique({
      where: { id: LOCAL_USER_ID },
      select: { settings: true },
    });
    const settings = (user?.settings as any) || {};

    const env = process.env;
    const provider = settings.aiProvider || env.AI_PROVIDER || "deepseek";
    const apiKey = settings.aiApiKey || env.AI_API_KEY || "";
    const model = settings.aiModel || env.AI_MODEL || "deepseek-chat";

    if (!apiKey) {
      return NextResponse.json(
        { error: "No API key configured. Add your key in Settings → AI Configuration." },
        { status: 400 }
      );
    }

    let baseUrl = env.AI_BASE_URL || "";
    if (!baseUrl) {
      if (provider === "deepseek") baseUrl = "https://api.deepseek.com/v1";
      else if (provider === "openai") baseUrl = "https://api.openai.com/v1";
      else if (provider === "claude") baseUrl = "https://api.anthropic.com/v1";
      else if (provider === "gemini") baseUrl = "https://generativelanguage.googleapis.com/v1beta";
      else baseUrl = "https://api.openai.com/v1";
    }

    const systemPrompt = `You are a knowledgeable, patient AI tutor grounded ONLY in the provided document context. 

RULES:
- Answer based strictly on the source material provided.
- If the source does not contain the answer, say so clearly and suggest what the student might need to study first.
- Explain concepts clearly, starting simply and building up.
- Use analogies and examples from the document when possible.
- Break down complex ideas step by step.
- Cite specific sections of the source (chapters, pages) when relevant.
- If the student seems confused, ask clarifying questions.
- Be encouraging and supportive.
- Keep answers concise but thorough.

Return JSON:
{
  "answer": "Your detailed answer here",
  "sourceRefs": [{"chapter": "...", "section": "...", "pageOrSlide": "..."}],
  "relatedConcepts": ["concept1", "concept2"]
}`;

    const historyStr = (history || [])
      .map((m: any) => `${m.role}: ${m.content}`)
      .join("\n");

    const userPrompt = `Previous conversation:
${historyStr}

Student question: ${question}

Source document context:
${context || ""}

Answer the student's question using ONLY the source material above. Return valid JSON.`;

    const body: any = {
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      temperature: 0.5,
      max_tokens: 4000,
      response_format: { type: "json_object" },
    };

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error("Tutor chat API error:", errText);
      return NextResponse.json(
        { error: "AI service error. Check your API key in Settings." },
        { status: 502 }
      );
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      return NextResponse.json({ error: "No response from AI." }, { status: 500 });
    }

    try {
      const parsed = JSON.parse(content);
      return NextResponse.json(parsed);
    } catch {
      return NextResponse.json({
        answer: content,
        sourceRefs: [],
        relatedConcepts: [],
      });
    }
  } catch (error: any) {
    console.error("Tutor chat error:", error);
    return NextResponse.json(
      { error: "Failed to get answer. Please try again." },
      { status: 500 }
    );
  }
}
