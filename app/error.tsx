"use client";

export default function Error({ retry }: { error: unknown; retry: () => void }) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#faf8f2] px-6 text-center">
      <h1 className="font-[var(--font-playfair)] text-3xl font-bold text-[#151512]">
        Something went wrong
      </h1>
      <p className="text-sm text-gray-600">Please try again in a moment.</p>
      <button
        type="button"
        onClick={() => retry()}
        className="rounded-md bg-[#8a1724] px-5 py-3 text-sm font-semibold text-white hover:bg-[#70131e]"
      >
        Try again
      </button>
    </main>
  );
}
