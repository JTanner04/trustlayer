import type { Metadata } from "next";
import Link from "next/link";
import s from "./status-page.module.css";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <main className={s.page}>
      <div className={s.card}>
        <Link href="/" className={s.brand}>TrustLayer<span>.</span></Link>
        <p className={s.eyebrow}>404 · NOT FOUND</p>
        <h1>We couldn’t find that page.</h1>
        <p>The link may be mistyped, or the profile or record may no longer exist.</p>
        <div className={s.actions}>
          <Link href="/" className={s.primary}>Go to homepage</Link>
          <Link href="/dashboard" className={s.secondary}>Open your workspace</Link>
        </div>
      </div>
    </main>
  );
}
