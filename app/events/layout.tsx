import { pageMeta } from "@/lib/site";

export const metadata = pageMeta(
  "Events",
  "The church calendar: services, gatherings and special events.",
  "/events"
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
