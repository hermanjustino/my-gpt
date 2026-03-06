import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import SignInButton from "@/components/SignInButton";

export default async function Home() {
  const session = await getServerSession(authOptions);

  if (session) {
    redirect("/chat");
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-950">
      <div className="flex flex-col items-center gap-8 p-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white mb-2">My GPT</h1>
          <p className="text-gray-400 text-lg">Powered by Claude Sonnet 4.6 on Vertex AI</p>
        </div>
        <SignInButton />
      </div>
    </main>
  );
}
