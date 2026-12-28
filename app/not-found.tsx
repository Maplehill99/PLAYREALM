import type { Metadata } from "next";

export const metadata: Metadata = { title: "Page not found · PlayRealm" };

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#faf8f4] text-[#333333] flex flex-col items-center justify-center gap-6 p-6 text-center">
      <h1 className="text-4xl font-bold">That page isn’t here</h1>
      {/* The home page is a static file, so this needs a full page load. */}
      <a href="/" className="rounded-full bg-[#bd4b06] px-8 py-4 text-lg font-semibold text-white">
        Go to the PlayRealm home page
      </a>
    </main>
  );
}
