import type { Metadata } from "next";
import JoinForm from "@/components/JoinForm";

export const metadata: Metadata = { title: "Join a focus group" };

export default function JoinPage() {
  return <JoinForm />;
}
