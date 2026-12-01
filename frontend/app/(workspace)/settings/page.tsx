import type { Metadata } from "next";
import { ProfileSettings } from "@/app/components/workspace/profile";
export const metadata: Metadata = { title: "Profile settings" };

export default function Page() {
  return <ProfileSettings />;
}
