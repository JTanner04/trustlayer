import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import WorkspaceShell from "@/app/components/workspace/shell";

const { router } = vi.hoisted(() => ({ router: { replace: vi.fn(), refresh: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/agreements/a1" }));
const { preview } = vi.hoisted(() => ({
  preview: { current: {} as { loading?: boolean; error?: string | null; reload?: () => Promise<void> } },
}));
vi.mock("@/app/components/workspace/preview-context", () => ({
  PreviewProvider: ({ children }: { children: ReactNode }) => children,
  usePreview: () => ({ profile: { display_name: "Alice Rivera" }, agreements: [], ...preview.current }),
}));

describe("WorkspaceShell", () => {
  beforeEach(() => { preview.current = {}; });

  it("shows a loading placeholder instead of half-loaded pages", () => {
    preview.current = { loading: true };
    render(<WorkspaceShell><p>page body</p></WorkspaceShell>);
    expect(screen.getByText("Loading your workspace…")).toBeInTheDocument();
    expect(screen.queryByText("page body")).not.toBeInTheDocument();
  });

  it("shows load errors with a retry", () => {
    const reload = vi.fn().mockResolvedValue(undefined);
    preview.current = { error: "Could not reach the TrustLayer API.", reload };
    render(<WorkspaceShell><p>page body</p></WorkspaceShell>);
    expect(screen.getByRole("alert")).toHaveTextContent("Could not reach the TrustLayer API.");
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(reload).toHaveBeenCalled();
  });

  it("highlights the current section and renders page content", () => {
    render(<WorkspaceShell><p>page body</p></WorkspaceShell>);
    expect(screen.getByText("page body")).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("page body");
  });

  it("signs out and returns to the login page", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);
    render(<WorkspaceShell><p /></WorkspaceShell>);
    fireEvent.click(screen.getByRole("button", { name: /sign out/i }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/login"));
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/logout", { method: "POST" });
  });
});
