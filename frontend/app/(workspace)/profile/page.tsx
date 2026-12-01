import type { Metadata } from "next";
import { PublicProfile } from "@/app/components/workspace/profile";
export const metadata: Metadata = { title: "My profile" };

export default function Page() {
  return <PublicProfile />;
}
