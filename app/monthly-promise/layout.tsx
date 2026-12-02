import { pageMeta } from "@/lib/site";

export const metadata = pageMeta(
  "Monthly Promise",
  "God's promise for every month and every day.",
  "/monthly-promise"
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
