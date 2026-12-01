import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/app/lib/safe-next";

describe("safeNextPath", () => {
  it.each([
    ["/agreements/new?participant=abc", "/agreements/new?participant=abc"],
    ["/settings", "/settings"],
  ])("keeps the same-site path %s", (input, expected) => {
    expect(safeNextPath(input)).toBe(expected);
  });

  it.each([
    [undefined], [["/a", "/b"]], [""], ["dashboard"], ["https://evil.example/x"], ["//evil.example/x"], ["/\\evil.example"], ["javascript:alert(1)"],
  ])("falls back to the dashboard for %j", (input) => {
    expect(safeNextPath(input)).toBe("/dashboard");
  });
});
