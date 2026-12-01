import type { Metadata } from "next";
import { NewAgreement } from "@/app/components/workspace/agreements";

export const metadata: Metadata = { title: "New agreement" };

// `?participant=<user id>` pre-fills the invitee, e.g. from a public profile's "Start an agreement" link.
export default async function Page({ searchParams }: PageProps<"/agreements/new">) {
  const { participant } = await searchParams;
  return <NewAgreement initialParticipant={typeof participant === "string" ? participant : ""} />;
}
