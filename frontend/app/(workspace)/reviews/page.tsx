import type { Metadata } from "next";
import { Reviews } from "@/app/components/workspace/reviews";
export const metadata: Metadata = { title: "Reviews" };

export default function Page() {
  return <Reviews />;
}
