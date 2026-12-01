import { describe, expect, it, vi } from "vitest";
import { authenticate } from "@/app/lib/auth-api";

const request = (body: string) => new Request("http://localhost/api/auth/login", { method: "POST", body, headers: { "Content-Type": "application/json" } });

describe("authenticate", () => {
  it("rejects a body that is not JSON", async () => {
    const response = await authenticate(request("not json"), "login");
    expect(response.status).toBe(400);
  });

  it("sets an httpOnly session cookie and hides the token from the browser", async () => {
    const fetchMock = vi.fn().mockResolvedValue(Response.json({ token: "jwt-token", user: { id: "u1", email: "a@b.test" } }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubEnv("TRUSTLAYER_API_URL", "http://api.internal:3001");

    const response = await authenticate(request(JSON.stringify({ email: "a@b.test", password: "x" })), "login");

    expect(fetchMock).toHaveBeenCalledWith("http://api.internal:3001/auth/login", expect.objectContaining({ method: "POST" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ user: { id: "u1", email: "a@b.test" } });
    const cookie = response.headers.get("set-cookie") ?? "";
    expect(cookie).toContain("trustlayer_session=jwt-token");
    expect(cookie.toLowerCase()).toContain("httponly");
    expect(cookie.toLowerCase()).toContain("samesite=lax");
  });

  it("passes upstream errors through without setting a cookie", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ error: "Invalid email or password." }, { status: 401 })));
    const response = await authenticate(request("{}"), "register");
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Invalid email or password." });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("returns 503 when the API cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    const response = await authenticate(request("{}"), "login");
    expect(response.status).toBe(503);
  });
});
