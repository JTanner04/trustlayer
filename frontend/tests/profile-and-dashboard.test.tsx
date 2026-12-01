import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Overview from "@/app/components/workspace/overview";
import { ProfileSettings, PublicProfile } from "@/app/components/workspace/profile";
import { Reviews } from "@/app/components/workspace/reviews";
import { makeAgreement, makeReview } from "./fixtures";

const saveProfile = vi.fn();
let preview: Record<string, unknown>;
vi.mock("next/navigation", () => ({ useParams: () => ({}), useRouter: () => ({}) }));
vi.mock("@/app/components/workspace/preview-context", () => ({ usePreview: () => preview }));

beforeEach(() => {
  saveProfile.mockReset();
  preview = {
    currentUserId: "11111111-1111-4111-8111-111111111111",
    profile: { display_name: "Alice Rivera", bio: "Designer", wallet_address: "" },
    agreements: [makeAgreement(), makeAgreement({ id: "a2", title: "Website copy", status: "completed" })],
    reviews: [makeReview({ agreement_id: "a2" })],
    saveProfile,
  };
});

describe("Overview", () => {
  it("greets the user and summarizes their record", () => {
    render(<Overview />);
    expect(screen.getByRole("heading", { name: "Welcome back, Alice." })).toBeInTheDocument();
    expect(screen.getByText("Great partner")).toBeInTheDocument();
  });
});

describe("ProfileSettings", () => {
  const submit = () => fireEvent.submit(screen.getByRole("button", { name: /save/i }).closest("form")!);

  it("requires a display name", () => {
    render(<ProfileSettings />);
    fireEvent.change(screen.getByLabelText(/display name/i), { target: { value: "  " } });
    submit();
    expect(screen.getByRole("alert")).toHaveTextContent("Enter a display name.");
  });

  it("rejects an address that is not base58", () => {
    render(<ProfileSettings />);
    fireEvent.change(screen.getByLabelText(/public wallet address/i), { target: { value: "0xNOT-A-SOLANA-ADDRESS" } });
    submit();
    expect(screen.getByRole("alert")).toHaveTextContent("Solana-style public address");
    expect(saveProfile).not.toHaveBeenCalled();
  });

  it("saves and confirms", async () => {
    saveProfile.mockResolvedValue(undefined);
    render(<ProfileSettings />);
    fireEvent.change(screen.getByLabelText(/about you/i), { target: { value: " Brand designer " } });
    submit();
    expect(await screen.findByRole("status")).toHaveTextContent("Profile updated.");
    expect(saveProfile).toHaveBeenCalledWith({ display_name: "Alice Rivera", bio: "Brand designer", wallet_address: "" });
  });
});

describe("PublicProfile (workspace view)", () => {
  it("copies the public profile link, not the workspace URL", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    render(<PublicProfile />);
    fireEvent.click(screen.getByRole("button", { name: /copy/i }));
    expect(await screen.findByText("Profile link copied.")).toBeInTheDocument();
    expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/profiles/11111111-1111-4111-8111-111111111111`);
  });
});

describe("Reviews", () => {
  it("lists received reviews", () => {
    render(<Reviews />);
    expect(screen.getByText("Great partner")).toBeInTheDocument();
  });
});
