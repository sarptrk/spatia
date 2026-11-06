import type { Metadata } from "next";
import Inbox from "@/components/Inbox";

export const metadata: Metadata = { title: "Email inbox" };

export default function InboxPage() {
  return <Inbox />;
}
