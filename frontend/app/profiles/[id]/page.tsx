import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import CopyButton from "@/app/components/copy-button";
import styles from "./public-profile.module.css";

type Review = {
  id: string;
  rating: number;
  review_text: string;
  verification_status: "pending" | "verified" | "failed";
  blockchain_transaction: string | null;
  created_at: string;
};

type PublicProfile = {
  user_id: string;
  display_name: string;
  bio: string;
  wallet_address: string | null;
  reviews: Review[];
};

// Cached per request so the page and its metadata share one API call.
const loadProfile = cache(async (id: string): Promise<PublicProfile> => {
  const apiUrl = process.env.TRUSTLAYER_API_URL ?? "http://127.0.0.1:3001";
  const response = await fetch(`${apiUrl}/profiles/${encodeURIComponent(id)}`, {
    cache: "no-store",
  });
  if (!response.ok) notFound();
  return response.json();
});

export async function generateMetadata({ params }: PageProps<"/profiles/[id]">): Promise<Metadata> {
  const profile = await loadProfile((await params).id);
  const description = `${profile.display_name}'s verified work history on TrustLayer: ${profile.reviews.length} review${profile.reviews.length === 1 ? "" : "s"} from completed agreements.`;
  return {
    title: `${profile.display_name} — reputation`,
    description,
    openGraph: { title: `${profile.display_name} on TrustLayer`, description, type: "profile" },
  };
}

export default async function PublicProfilePage({ params }: PageProps<"/profiles/[id]">) {
  const { id } = await params;
  const profile = await loadProfile(id);
  // Signed-out visitors log in first, then continue straight to the pre-filled agreement form.
  const invitePath = `/agreements/new?participant=${profile.user_id}`;
  const signedIn = (await cookies()).has("trustlayer_session");
  const inviteHref = signedIn ? invitePath : `/login?next=${encodeURIComponent(invitePath)}`;
  const verified = profile.reviews.filter((review) => review.verification_status === "verified").length;
  const average = profile.reviews.length
    ? (profile.reviews.reduce((total, review) => total + review.rating, 0) / profile.reviews.length).toFixed(1)
    : "-";

  return (
    <main className={styles.page}>
      <nav className={styles.nav}>
        <Link href="/" className={styles.brand}>TrustLayer<span>.</span></Link>
        <Link href="/login" className={styles.login}>Log in</Link>
      </nav>
      <section className={styles.hero}>
        <p className={styles.eyebrow}>PUBLIC REPUTATION PROFILE</p>
        <h1>{profile.display_name}</h1>
        <p>{profile.bio || "This TrustLayer member has not added a bio yet."}</p>
        <code>{profile.user_id}</code>
        <div className={styles.actions}>
          <Link href={inviteHref} className={styles.primary}>
            Start an agreement with {profile.display_name.split(" ")[0]}
          </Link>
          <CopyButton value={profile.user_id} label="Copy user ID" className={styles.secondary} />
        </div>
      </section>
      <section className={styles.metrics} aria-label="Reputation summary">
        <div><strong>{average}</strong><span>Average rating</span></div>
        <div><strong>{profile.reviews.length}</strong><span>Received reviews</span></div>
        <div><strong>{verified}</strong><span>Verified records</span></div>
      </section>
      <section className={styles.reviews}>
        <div className={styles.sectionHeading}>
          <div><p className={styles.eyebrow}>REPUTATION HISTORY</p><h2>Reviews received</h2></div>
          {profile.wallet_address && <code title="Public wallet address">Wallet: {profile.wallet_address}</code>}
        </div>
        {profile.reviews.length ? profile.reviews.map((review) => (
          <article key={review.id} className={styles.review}>
            <div><strong>{"★".repeat(review.rating)}<span>{"★".repeat(5 - review.rating)}</span></strong><time>{new Date(review.created_at).toLocaleDateString()}</time></div>
            <p>{review.review_text}</p>
            <footer>
              <span className={review.verification_status === "verified" ? styles.verified : styles.failed}>{review.verification_status}</span>
              {review.blockchain_transaction && <a href={`https://explorer.solana.com/tx/${review.blockchain_transaction}?cluster=devnet`} target="_blank" rel="noreferrer">Verify on Solana Explorer</a>}
            </footer>
          </article>
        )) : <p className={styles.empty}>No reviews have been received yet.</p>}
      </section>
    </main>
  );
}
