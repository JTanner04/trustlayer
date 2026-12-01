import type { Metadata } from "next";
import { Agreements } from "@/app/components/workspace/agreements";
export const metadata: Metadata = { title: "Agreements" };

export default function Page() {
  return <Agreements />;
}
