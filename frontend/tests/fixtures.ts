import { CURRENT_USER, type Agreement, type Review } from "@/app/components/workspace/model";

export const BOB = "22222222-2222-4222-8222-222222222222";

export const makeAgreement = (overrides: Partial<Agreement> = {}): Agreement => ({
  id: "a1", creator_id: CURRENT_USER, participant_id: BOB, title: "Logo design", description: "Three concepts",
  status: "open", accepted_at: "2026-11-01T00:00:00Z", date: "2026-11-01T00:00:00Z", ...overrides,
});

export const makeReview = (overrides: Partial<Review> = {}): Review => ({
  id: "r1", agreement_id: "a1", reviewer_id: BOB, reviewed_user_id: CURRENT_USER, rating: 5, review_text: "Great partner",
  verification_status: "verified", blockchain_transaction: "5sig", date: "2026-11-02T00:00:00Z", ...overrides,
});
