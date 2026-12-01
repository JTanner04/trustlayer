import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AuthScreen from "@/app/components/auth-screen";

const { router } = vi.hoisted(() => ({ router: { replace: vi.fn(), refresh: vi.fn() } }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const type = (label: RegExp, value: string) => fireEvent.change(screen.getByLabelText(label), { target: { value } });
const submit = () => fireEvent.submit(screen.getByRole("form"));

describe("AuthScreen", () => {
  beforeEach(() => { router.replace.mockReset(); router.refresh.mockReset(); });

  it("rejects mismatched passwords on sign-up without calling the API", () => {
    const fetchMock = vi.fn(); vi.stubGlobal("fetch", fetchMock);
    render(<AuthScreen mode="signup" />);
    type(/full name/i, "Alice"); type(/email/i, "a@b.test");
    type(/^password$/i, "long-enough-password"); type(/confirm password/i, "different-password");
    submit();
    expect(screen.getByRole("alert")).toHaveTextContent("do not match");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("requires a 12-character password on sign-up", () => {
    render(<AuthScreen mode="signup" />);
    type(/^password$/i, "short"); type(/confirm password/i, "short");
    submit();
    expect(screen.getByRole("alert")).toHaveTextContent("at least 12 characters");
  });

  it("registers and goes to the dashboard", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ user: { id: "u1" } }));
    vi.stubGlobal("fetch", fetchMock);
    render(<AuthScreen mode="signup" />);
    type(/full name/i, " Alice Rivera "); type(/email/i, " a@b.test ");
    type(/^password$/i, "long-enough-password"); type(/confirm password/i, "long-enough-password");
    submit();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/dashboard"));
    expect(fetchMock).toHaveBeenCalledWith("/api/auth/register", expect.objectContaining({
      body: JSON.stringify({ email: "a@b.test", password: "long-enough-password", display_name: "Alice Rivera" }),
    }));
  });

  it("shows the API's error message on a failed login", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: "Invalid email or password." }, { status: 401 })));
    render(<AuthScreen mode="login" />);
    type(/email/i, "a@b.test"); type(/^password$/i, "wrong");
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
    expect(router.replace).not.toHaveBeenCalled();
  });

  it("explains when the server cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    render(<AuthScreen mode="login" />);
    type(/email/i, "a@b.test"); type(/^password$/i, "pw");
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("Could not reach TrustLayer");
  });

  it("toggles password visibility", () => {
    render(<AuthScreen mode="login" />);
    const input = screen.getByLabelText(/^password$/i);
    expect(input).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(input).toHaveAttribute("type", "text");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute("aria-pressed", "true");
  });

  it("continues to the requested page after logging in", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ user: { id: "u1" } })));
    render(<AuthScreen mode="login" next="/agreements/new?participant=abc" />);
    expect(screen.getByRole("link", { name: /create an account/i })).toHaveAttribute("href", "/signup?next=%2Fagreements%2Fnew%3Fparticipant%3Dabc");
    type(/email/i, "a@b.test"); type(/^password$/i, "pw");
    submit();
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/agreements/new?participant=abc"));
  });
});
