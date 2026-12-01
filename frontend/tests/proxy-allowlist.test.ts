import { describe, expect, it } from "vitest";
import { isAllowedBackendRequest } from "@/app/lib/proxy-allowlist";

const id = "0f8fad5b-d9cb-469f-a165-70867728950e";

describe("isAllowedBackendRequest", () => {
  it.each([
    ["GET", ["me"]],
    ["GET", ["agreements"]],
    ["POST", ["agreements"]],
    ["GET", ["agreements", id]],
    ["POST", ["agreements", id, "accept"]],
    ["POST", ["agreements", id, "complete"]],
    ["GET", ["reviews"]],
    ["POST", ["reviews"]],
    ["GET", ["reviews", id, "verification"]],
    ["GET", ["profiles", id]],
    ["PUT", ["profiles", id]],
  ])("allows %s /%s", (method, path) => {
    expect(isAllowedBackendRequest(path, method)).toBe(true);
  });

  it.each([
    ["GET", ["auth", "login"]],
    ["POST", ["auth", "register"]],
    ["DELETE", ["agreements", id]],
    ["PUT", ["agreements", id]],
    ["POST", ["agreements", id, "delete"]],
    ["GET", ["agreements", id, "accept"]],
    ["POST", ["me"]],
    ["GET", ["health"]],
    ["GET", ["profiles", id, "extra"]],
  ])("blocks %s /%s", (method, path) => {
    expect(isAllowedBackendRequest(path, method)).toBe(false);
  });
});
