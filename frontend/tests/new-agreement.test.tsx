import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NewAgreement } from "@/app/components/workspace/agreements";

const { push, router } = vi.hoisted(() => { const push = vi.fn(); return { push, router: { push } }; });
const createAgreement = vi.fn();
const findMember = vi.fn();
const SELF = "11111111-1111-4111-8111-111111111111";
const OTHER = "22222222-2222-4222-8222-222222222222";

vi.mock("next/navigation", () => ({ useRouter: () => router, useParams: () => ({}) }));
vi.mock("@/app/components/workspace/preview-context", () => ({ usePreview: () => ({ createAgreement, currentUserId: SELF, findMember }) }));

function fill(title: string, participant: string, description = "") {
  fireEvent.change(screen.getByLabelText(/agreement title/i), { target: { value: title } });
  fireEvent.change(screen.getByLabelText(/participant user id/i), { target: { value: participant } });
  fireEvent.change(screen.getByLabelText(/description/i), { target: { value: description } });
  // Submit the form directly so the component's own validation runs, not the browser's.
  fireEvent.submit(screen.getByRole("button", { name: /create agreement/i }).closest("form")!);
}

describe("NewAgreement", () => {
  beforeEach(() => { push.mockReset(); createAgreement.mockReset(); findMember.mockReset().mockResolvedValue("Bob Chen"); });

  it("requires a title", async () => {
    render(<NewAgreement />);
    fill("   ", OTHER);
    await act(async () => {});
    expect(screen.getByRole("alert")).toHaveTextContent("Add a title");
    expect(createAgreement).not.toHaveBeenCalled();
  });

  it("rejects an ID that is not a UUID", () => {
    render(<NewAgreement />);
    fill("Logo design", "bob");
    expect(screen.getByRole("alert")).toHaveTextContent("valid user ID");
    expect(createAgreement).not.toHaveBeenCalled();
  });

  it("rejects the user's own ID", () => {
    render(<NewAgreement />);
    fill("Logo design", SELF);
    expect(screen.getByRole("alert")).toHaveTextContent("valid user ID");
  });

  it("creates the agreement and opens it", async () => {
    createAgreement.mockResolvedValue("new-id");
    render(<NewAgreement />);
    fill("  Logo design  ", OTHER, "Three concepts");
    await waitFor(() => expect(push).toHaveBeenCalledWith("/agreements/new-id"));
    expect(createAgreement).toHaveBeenCalledWith({ title: "Logo design", participant_id: OTHER, description: "Three concepts" });
  });

  it("shows the API error when creation fails", async () => {
    createAgreement.mockRejectedValue(new Error("Participant not found."));
    render(<NewAgreement />);
    fill("Logo design", OTHER);
    expect(await screen.findByRole("alert")).toHaveTextContent("Participant not found.");
    expect(push).not.toHaveBeenCalled();
  });

  it("pre-fills the participant from an invite link and names them", async () => {
    render(<NewAgreement initialParticipant={OTHER} />);
    expect(screen.getByLabelText(/participant user id/i)).toHaveValue(OTHER);
    expect(await screen.findByText("✓ Inviting Bob Chen")).toBeInTheDocument();
    expect(findMember).toHaveBeenCalledWith(OTHER);
  });

  it("says when no member has the ID", async () => {
    findMember.mockResolvedValue(null);
    render(<NewAgreement />);
    fireEvent.change(screen.getByLabelText(/participant user id/i), { target: { value: OTHER } });
    expect(await screen.findByText("No TrustLayer member has this ID.")).toBeInTheDocument();
  });

  it("does not look up incomplete IDs or the user's own ID", async () => {
    render(<NewAgreement />);
    fireEvent.change(screen.getByLabelText(/participant user id/i), { target: { value: "2222" } });
    fireEvent.change(screen.getByLabelText(/participant user id/i), { target: { value: SELF } });
    await act(async () => {});
    expect(findMember).not.toHaveBeenCalled();
  });
});
