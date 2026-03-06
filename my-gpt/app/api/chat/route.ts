import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { GoogleAuth } from "google-auth-library";

export const runtime = "nodejs";
export const maxDuration = 60;

const PROJECT_ID = process.env.GCP_PROJECT_ID!;
const REGION = process.env.GCP_REGION!;
const MODEL = process.env.VERTEX_AI_MODEL!;

const VERTEX_ENDPOINT = `https://aiplatform.googleapis.com/v1/projects/${PROJECT_ID}/locations/global/publishers/anthropic/models/${MODEL}:streamRawPredict`;

async function getAccessToken(): Promise<string> {
  const auth = new GoogleAuth({
    scopes: ["https://www.googleapis.com/auth/cloud-platform"],
  });
  const client = await auth.getClient();
  const tokenResponse = await client.getAccessToken();
  if (!tokenResponse.token) throw new Error("Failed to get access token");
  return tokenResponse.token;
}

export async function POST(req: Request) {
  // Auth guard - must be signed in
  const session = await getServerSession(authOptions);
  if (!session) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const { messages } = await req.json();

  if (!messages || !Array.isArray(messages)) {
    return new Response(JSON.stringify({ error: "Invalid messages" }), {
      status: 400,
      headers: { "Content-Type": "application/json" },
    });
  }

  try {
    const accessToken = await getAccessToken();

    const vertexResponse = await fetch(VERTEX_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        anthropic_version: "vertex-2023-10-16",
        messages,
        max_tokens: 8096,
        stream: true,
      }),
    });

    if (!vertexResponse.ok) {
      const errText = await vertexResponse.text();
      console.error("Vertex AI error:", errText);
      return new Response(JSON.stringify({ error: "Upstream error", detail: errText }), {
        status: vertexResponse.status,
        headers: { "Content-Type": "application/json" },
      });
    }

    // Stream the SSE response directly back to the client
    return new Response(vertexResponse.body, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (err) {
    console.error("Chat API error:", err);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
