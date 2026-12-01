import { pageMeta } from "@/lib/site";

export const metadata = pageMeta(
  "Prayer Request",
  "Share your prayer request. Our church family will pray with you.",
  "/prayer-request"
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
