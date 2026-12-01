import type { Metadata } from "next";
import { Verification } from "@/app/components/workspace/reviews";
export const metadata: Metadata = { title: "Review verification" };

export default function Page() {
  return <Verification />;
}
