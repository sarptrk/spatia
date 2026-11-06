import type { Metadata } from "next";
import Studio from "@/components/arch/Studio";

export const metadata: Metadata = { title: "Architect studio" };

export default function StudioPage() {
  return <Studio />;
}
