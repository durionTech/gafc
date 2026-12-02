import { pageMeta } from "@/lib/site";

export const metadata = pageMeta(
  "About Us",
  "Our founder, pastors and the dedication of Grace Apostolic Faith Church Trust.",
  "/about"
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
