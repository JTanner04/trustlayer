"use client";

import { useState } from "react";

/** Copies a value and announces the result to screen readers. */
export default function CopyButton({ value, label, className }: { value: string; label: string; className?: string }) {
  const [message, setMessage] = useState("");
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copied.");
    } catch {
      setMessage("Copy failed. Select the text and copy it instead.");
    }
  }
  return (
    <>
      <button type="button" className={className} onClick={() => void copy()}>
        {label}
      </button>
      <span role="status" aria-live="polite" style={{ marginLeft: 8, fontSize: "0.85em" }}>
        {message}
      </span>
    </>
  );
}
