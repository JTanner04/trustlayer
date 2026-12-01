"use client";

import Link from "next/link";
import { useEffect } from "react";
import s from "./status-page.module.css";

export default function AppError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => console.error(error), [error]);
  return (
    <main className={s.page}>
      <div className={s.card}>
        <Link href="/" className={s.brand}>TrustLayer<span>.</span></Link>
        <p className={s.eyebrow}>UNEXPECTED ERROR</p>
        <h1>Something went wrong.</h1>
        <p>This is usually temporary. Try again, and if it keeps happening, check that the TrustLayer API is running.</p>
        <div className={s.actions}>
          <button type="button" className={s.primary} onClick={() => retry()}>Try again</button>
          <Link href="/" className={s.secondary}>Go to homepage</Link>
        </div>
      </div>
    </main>
  );
}
