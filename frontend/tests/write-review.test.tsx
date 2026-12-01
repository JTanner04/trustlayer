import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WriteReview } from "@/app/components/workspace/reviews";
import { CURRENT_USER, type Agreement, type Review } from "@/app/components/workspace/model";

const { push, router } = vi.hoisted(() => { const push = vi.fn(); return { push, router: { push } }; });
const addReview = vi.fn();
let preview: { agreements: Agreement[]; reviews: Review[]; addReview: typeof addReview };

vi.mock("next/navigation", () => ({ useRouter: () => router, useParams: () => ({ id: "a1" }) }));
vi.mock("@/app/components/workspace/preview-context", () => ({ usePreview: () => preview }));

const agreement = (status: Agreement["status"]): Agreement => ({
  id: "a1", creator_id: CURRENT_USER, participant_id: "bob", title: "Logo design", description: "", status, accepted_at: "2026-11-01", date: "2026-11-01",
});
const submit = () => fireEvent.submit(screen.getByRole("button", { name: /submit review/i }).closest("form")!);

describe("WriteReview", () => {
  beforeEach(() => {
    push.mockReset(); addReview.mockReset();
    preview = { agreements: [agreement("completed")], reviews: [], addReview };
  });

  it("is unavailable until the agreement is completed", () => {
    preview.agreements = [agreement("open")];
    render(<WriteReview />);
    expect(screen.getByText("Complete the agreement first")).toBeInTheDocument();
  });

  it("allows only one review per participant", () => {
    preview.reviews = [{ id: "r1", agreement_id: "a1", reviewer_id: CURRENT_USER, reviewed_user_id: "bob", rating: 5, review_text: "Great", verification_status: "pending", blockchain_transaction: null, date: "2026-11-02" }];
    render(<WriteReview />);
    expect(screen.getByText("You’ve already reviewed this agreement")).toBeInTheDocument();
  });

  it("requires a rating and review text", () => {
    render(<WriteReview />);
    submit();
    expect(screen.getByRole("alert")).toHaveTextContent("Choose a rating");
    expect(addReview).not.toHaveBeenCalled();
  });

  it("submits the chosen rating and trimmed text", async () => {
    addReview.mockResolvedValue(undefined);
    render(<WriteReview />);
    fireEvent.click(screen.getByRole("radio", { name: "4 stars" }));
    expect(screen.getByText("4 out of 5 stars")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/your review/i), { target: { value: "  On time and clear.  " } });
    submit();
    await waitFor(() => expect(push).toHaveBeenCalledWith("/agreements/a1"));
    expect(addReview).toHaveBeenCalledWith("a1", 4, "On time and clear.");
  });
});
