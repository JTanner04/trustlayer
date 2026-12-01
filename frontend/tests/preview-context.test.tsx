import { render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PreviewProvider, usePreview } from "@/app/components/workspace/preview-context";
import { CURRENT_USER, person } from "@/app/components/workspace/model";

// Next's router is a stable object; a new one per render would re-trigger the provider's load effect.
const { replace, router } = vi.hoisted(() => {
  const replace = vi.fn();
  return { replace, router: { replace, push: () => {} } };
});
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const ME = "11111111-1111-4111-8111-111111111111";
const BOB = "22222222-2222-4222-8222-222222222222";

function Probe() {
  const { loading, error, agreements, reviews, profile } = usePreview();
  if (loading) return <p>loading</p>;
  if (error) return <p role="alert">{error}</p>;
  return <p>{`${profile.display_name}|${agreements.map((a) => `${a.creator_id}>${a.participant_id}`).join(",")}|${reviews.length}`}</p>;
}

function routes(map: Record<string, { status?: number; body: unknown }>) {
  return vi.fn(async (url: string) => {
    const key = url.replace("/api/backend/", "");
    const hit = map[key];
    if (!hit) return Response.json({ error: `unexpected ${key}` }, { status: 500 });
    return Response.json(hit.body, { status: hit.status ?? 200 });
  });
}

describe("PreviewProvider", () => {
  beforeEach(() => replace.mockReset());

  it("loads the workspace and maps the signed-in user to the local alias", async () => {
    vi.stubGlobal("fetch", routes({
      me: { body: { user: { id: ME }, profile: { display_name: "Alice", bio: "", wallet_address: null } } },
      agreements: { body: [{ id: "a1", creator_id: ME, participant_id: BOB, title: "T", description: "", status: "open", accepted_at: null, created_at: "2026-11-01" }] },
      "reviews?scope=received": { body: [{ id: "r1", agreement_id: "a1", reviewer_id: BOB, reviewed_user_id: ME, rating: 5, review_text: "", verification_status: "pending", blockchain_transaction: null, created_at: "2026-11-02" }] },
      "reviews?scope=given": { body: [] },
      [`profiles/${BOB}`]: { body: { display_name: "Bob Chen" } },
    }));
    render(<PreviewProvider><Probe /></PreviewProvider>);
    expect(await screen.findByText(`Alice|${CURRENT_USER}>${BOB}|1`)).toBeInTheDocument();
    expect(person(BOB).name).toBe("Bob Chen");
  });

  it("redirects to login when the session is missing or expired", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "Please log in to continue." }, { status: 401 })));
    render(<PreviewProvider><Probe /></PreviewProvider>);
    window.history.replaceState(null, "", "/agreements/a1?tab=reviews");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/login?next=%2Fagreements%2Fa1%3Ftab%3Dreviews"));
  });

  it("shows an error for other failures instead of redirecting", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Response.json({ error: "Could not reach the TrustLayer API." }, { status: 503 })));
    render(<PreviewProvider><Probe /></PreviewProvider>);
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach the TrustLayer API.");
    expect(replace).not.toHaveBeenCalled();
  });
});
