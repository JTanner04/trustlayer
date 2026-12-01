import type { Metadata } from "next";
import { WriteReview } from "@/app/components/workspace/reviews";
export const metadata: Metadata = { title: "Write a review" };

export default function Page() {
  return <WriteReview />;
}
