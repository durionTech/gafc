import { pageMeta } from "@/lib/site";

export const metadata = pageMeta(
  "Hit Songs",
  "Worship songs by Rev. Samuel Issac Newton, from the album Yesuvae Umakkaga.",
  "/hit-songs"
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
