import type { Metadata } from "next";
import { AgreementDetail } from "@/app/components/workspace/agreements";
export const metadata: Metadata = { title: "Agreement" };

export default function Page() {
  return <AgreementDetail />;
}
