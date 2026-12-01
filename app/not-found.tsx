import Link from "next/link";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[#faf8f2]">
      <Navbar />
      <section className="flex flex-col items-center gap-4 px-6 py-24 text-center">
        <h1 className="font-[var(--font-playfair)] text-3xl font-bold text-[#151512]">
          Page not found
        </h1>
        <p className="text-sm text-gray-600">
          The page you are looking for does not exist or has moved.
        </p>
        <Link
          href="/"
          className="rounded-md bg-[#8a1724] px-5 py-3 text-sm font-semibold text-white hover:bg-[#70131e]"
        >
          Back to Home
        </Link>
      </section>
      <Footer />
    </main>
  );
}
