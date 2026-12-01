import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AgreementDetail, Agreements } from "@/app/components/workspace/agreements";
import { CURRENT_USER } from "@/app/components/workspace/model";
import { BOB, makeAgreement, makeReview } from "./fixtures";

const acceptAgreement = vi.fn();
const completeAgreement = vi.fn();
let preview: Record<string, unknown>;
vi.mock("next/navigation", () => ({ useParams: () => ({ id: "a1" }), useRouter: () => ({}) }));
vi.mock("@/app/components/workspace/preview-context", () => ({ usePreview: () => preview }));

beforeEach(() => {
  acceptAgreement.mockReset(); completeAgreement.mockReset();
  preview = { agreements: [makeAgreement()], reviews: [], acceptAgreement, completeAgreement };
});

describe("AgreementDetail", () => {
  it("shows a not-found state for an unknown agreement", () => {
    preview.agreements = [];
    render(<AgreementDetail />);
    expect(screen.getByText("Agreement not found")).toBeInTheDocument();
  });

  it("lets the invited participant accept", async () => {
    acceptAgreement.mockResolvedValue(undefined);
    preview.agreements = [makeAgreement({ creator_id: BOB, participant_id: CURRENT_USER, accepted_at: null })];
    render(<AgreementDetail />);
    fireEvent.click(screen.getByRole("button", { name: /accept agreement/i }));
    expect(acceptAgreement).toHaveBeenCalledWith("a1");
    expect(await screen.findByText(/Agreement accepted/)).toBeInTheDocument();
  });

  it("tells the creator to wait for acceptance", () => {
    preview.agreements = [makeAgreement({ accepted_at: null })];
    render(<AgreementDetail />);
    expect(screen.getByRole("heading", { name: "Waiting for acceptance" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /mark complete/i })).not.toBeInTheDocument();
  });

  it("asks for confirmation before completing", async () => {
    completeAgreement.mockResolvedValue(undefined);
    render(<AgreementDetail />);
    fireEvent.click(screen.getByRole("button", { name: /mark complete/i }));
    expect(completeAgreement).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: /confirm completion/i }));
    expect(completeAgreement).toHaveBeenCalledWith("a1");
    expect(await screen.findByText("Marked complete. You can now leave a review.")).toBeInTheDocument();
  });

  it("moves keyboard focus to the next step instead of losing it", async () => {
    completeAgreement.mockResolvedValue(undefined);
    render(<AgreementDetail />);
    fireEvent.click(screen.getByRole("button", { name: /mark complete/i }));
    expect(screen.getByRole("button", { name: /confirm completion/i })).toHaveFocus();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: /mark complete/i })).toHaveFocus();
  });

  it("shows the API error when completion fails", async () => {
    completeAgreement.mockRejectedValue(new Error("Agreement must be accepted first."));
    render(<AgreementDetail />);
    fireEvent.click(screen.getByRole("button", { name: /mark complete/i }));
    fireEvent.click(screen.getByRole("button", { name: /confirm completion/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Agreement must be accepted first.");
  });

  it("invites a review once the agreement is completed", () => {
    preview.agreements = [makeAgreement({ status: "completed" })];
    render(<AgreementDetail />);
    expect(screen.getByRole("heading", { name: /share your experience/i })).toBeInTheDocument();
  });

  it("notes when the user's review is already on the record", () => {
    preview.agreements = [makeAgreement({ status: "completed" })];
    preview.reviews = [makeReview({ reviewer_id: CURRENT_USER, reviewed_user_id: BOB })];
    render(<AgreementDetail />);
    expect(screen.getByRole("heading", { name: /your review is on the record/i })).toBeInTheDocument();
  });
});

describe("Agreements list", () => {
  it("filters by search text", () => {
    preview.agreements = [makeAgreement(), makeAgreement({ id: "a2", title: "Website copy", status: "completed" })];
    render(<Agreements />);
    expect(screen.getByText("Logo design")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Search agreements"), { target: { value: "website" } });
    expect(screen.queryByText("Logo design")).not.toBeInTheDocument();
    expect(screen.getByText("Website copy")).toBeInTheDocument();
  });

  it("filters by status", () => {
    preview.agreements = [makeAgreement(), makeAgreement({ id: "a2", title: "Website copy", status: "completed" })];
    render(<Agreements />);
    fireEvent.click(screen.getByRole("button", { name: /^completed/i }));
    expect(screen.queryByText("Logo design")).not.toBeInTheDocument();
    expect(screen.getByText("Website copy")).toBeInTheDocument();
  });
});
