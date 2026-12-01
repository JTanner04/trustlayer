"use client";

import Link from "next/link";
import { useEffect } from "react";
import { Empty } from "../components/workspace/ui";
import s from "../components/workspace/workspace.module.css";

export default function WorkspaceError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <Empty title="Something went wrong on this page">
      <p>Your data is safe. Try again, or go back to your overview.</p>
      <div className={s.inlineActions} style={{ justifyContent: "center" }}>
        <button type="button" className={s.primary} onClick={() => retry()}>Try again</button>
        <Link className={s.secondary} href="/dashboard">Back to overview</Link>
      </div>
    </Empty>
  );
}
