import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import CopyButton from "@/app/components/copy-button";

const setClipboard = (writeText: (value: string) => Promise<void>) =>
  Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });

describe("CopyButton", () => {
  it("copies the value and announces it", async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    setClipboard(writeText);
    render(<CopyButton value="user-123" label="Copy user ID" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy user ID" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Copied.");
    expect(writeText).toHaveBeenCalledWith("user-123");
  });

  it("explains when the clipboard is unavailable", async () => {
    setClipboard(vi.fn().mockRejectedValue(new Error("denied")));
    render(<CopyButton value="user-123" label="Copy user ID" />);
    fireEvent.click(screen.getByRole("button", { name: "Copy user ID" }));
    expect(await screen.findByRole("status")).toHaveTextContent("Copy failed");
  });
});
