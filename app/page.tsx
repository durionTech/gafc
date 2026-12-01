import TopBar from "@/components/TopBar";
import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import HeartCalling from "@/components/HeartCalling";
import FAQ from "@/components/FAQ";
import Gallery from "@/components/Gallery";
import Footer from "@/components/Footer";
import VerseBar from "@/components/VerseBar";
import { latestVerse } from "@/lib/verse";
import { pageMeta, siteDescription, siteName, siteUrl } from "@/lib/site";

export const metadata = pageMeta(undefined, siteDescription, "/");

// The verse is rebuilt every five minutes; the bar also updates live in the browser.
export const revalidate = 300;

// Add the street address and service times once the church has confirmed them.
const church = {
  "@context": "https://schema.org",
  "@type": "Church",
  name: siteName,
  description: siteDescription,
  telephone: "+919884088744",
  email: "gafc.official@gmail.com",
  ...(siteUrl && { url: siteUrl, logo: `${siteUrl}/images/gafc_logo.jpeg` }),
};

export default async function Home() {
  const verse = await latestVerse();

  return (
    <main className="min-h-screen bg-[#faf8f2]"> 
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(church).replace(/</g, "\\u003c"),
        }}
      />
      <TopBar /> 
      <VerseBar initial={verse} />
      <Navbar /> 
      <Hero />
      <HeartCalling />
       <Gallery />
       <FAQ />
       <Footer />
    </main>
  );
}