import type { Metadata } from "next";
import SignupList from "@/components/SignupList";

export const metadata: Metadata = { title: "Sign-up list" };

export default function ModeratorPage() {
  return <SignupList />;
}
