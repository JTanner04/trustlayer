import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import WorkspaceShell from "@/app/components/workspace/shell";

const { router } = vi.hoisted(() => ({ router: { replace: vi.fn(), refresh: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/agreements/a1" }));
vi.mock("@/app/components/workspace/preview-context", () => ({
  PreviewProvider: ({ children }: { children: ReactNode }) => children,
  usePreview: () => ({ profile: { display_name: "Alice Rivera" }, agreements: [] }),
}));

describe("WorkspaceShell", () => {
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
