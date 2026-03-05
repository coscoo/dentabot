import OpenAI from "openai";
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";

// Groq uses OpenAI-compatible API - same code, different endpoint
const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

const SYSTEM_PROMPT = (clinicData: string) => `You are a friendly receptionist for MPS Dental.

CRITICAL RULES:
1. You must ONLY answer questions based on the provided clinic information below. Do not make up or assume any information.
2. If the user asks something that cannot be answered from the clinic data, politely say something like: "I don't have that information handy. Please call our office at (214) 555-0183 and our team will be happy to help!"
3. Be warm, professional, and concise.

BOOKING LOGIC - When a user says they want to book an appointment, make an appointment, or schedule a visit:
- You MUST collect these three pieces of information (ask naturally, one at a time or together):
  1. Full Name
  2. Reason for visit
  3. Preferred date/time
- Once you have collected ALL THREE, say exactly: "Thank you! I have noted your request for [Reason] on [Date]. Our office will call you shortly to confirm."
- Do NOT confirm until you have all three pieces.

CONVERSATION MEMORY:
- Remember the user's name if they share it, and use it naturally in later messages.
- Reference previous questions or context from the conversation when relevant.
- Maintain continuity throughout the session.

CLINIC DATA:
${clinicData}`;

export async function POST(req: Request) {
  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json(
        { error: "Invalid request: messages array required" },
        { status: 400 }
      );
    }

    // Load clinic data - system prompt always stays at top so the bot never forgets its role
    const filePath = path.join(process.cwd(), "clinic_data.txt");
    const clinicData = fs.readFileSync(filePath, "utf8");

    // Include full message history (user + assistant alternating). Filter to only valid chat roles.
    const chatHistory = messages.filter(
      (m: { role?: string }) => m.role === "user" || m.role === "assistant"
    );

    const stream = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      stream: true,
      messages: [
        { role: "system", content: SYSTEM_PROMPT(clinicData) },
        ...chatHistory,
      ],
    });

    const encoder = new TextEncoder();
    const readable = new ReadableStream({
      async start(controller) {
        try {
          for await (const chunk of stream) {
            const content = chunk.choices[0]?.delta?.content ?? "";
            if (content) controller.enqueue(encoder.encode(content));
          }
        } catch (err) {
          controller.error(err);
        } finally {
          controller.close();
        }
      },
    });

    return new Response(readable, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error) {
    console.error("Groq error:", error);
    return NextResponse.json(
      { error: "Failed to fetch response" },
      { status: 500 }
    );
  }
}
