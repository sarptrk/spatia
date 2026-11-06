import type { Metadata } from "next";
import { Suspense } from "react";
import Confirmed from "@/components/Confirmed";

export const metadata: Metadata = { title: "You're signed up" };

async function ConfirmedFromQuery({ searchParams }: { searchParams: PageProps<"/join/confirmed">["searchParams"] }) {
  const { id } = await searchParams;
  return <Confirmed id={typeof id === "string" ? id : undefined} />;
}

export default function ConfirmedPage({ searchParams }: PageProps<"/join/confirmed">) {
  return (
    <Suspense fallback={null}>
      <ConfirmedFromQuery searchParams={searchParams} />
    </Suspense>
  );
}
