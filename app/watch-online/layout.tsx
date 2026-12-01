import { pageMeta } from "@/lib/site";

export const metadata = pageMeta(
  "Watch Online",
  "Watch worship from Grace Apostolic Faith Church and send a prayer request.",
  "/watch-online"
);

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
