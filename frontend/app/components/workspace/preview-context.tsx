"use client";

import { useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { CURRENT_USER, rememberDisplayNames, type Agreement, type Profile, type Review } from "./model";

type State = { currentUserId: string; agreements: Agreement[]; reviews: Review[]; profile: Profile; loading: boolean; error: string | null };
type WorkspaceContext = State & {
  reload: () => Promise<void>;
  createAgreement: (input: Pick<Agreement, "title" | "description" | "participant_id">) => Promise<string>;
  acceptAgreement: (id: string) => Promise<void>;
  completeAgreement: (id: string) => Promise<void>;
  addReview: (agreementId: string, rating: number, text: string) => Promise<void>;
  saveProfile: (profile: Profile) => Promise<void>;
  findMember: (id: string) => Promise<string | null>;
};
const Context = createContext<WorkspaceContext | null>(null);
const emptyProfile: Profile = { display_name: "", bio: "", wallet_address: "" };
const alias = (id: unknown, userId: string) => id === userId ? CURRENT_USER : String(id);
const toAgreement = (value: Record<string, unknown>, userId: string): Agreement => ({ ...value, creator_id: alias(value.creator_id, userId), participant_id: alias(value.participant_id, userId), status: value.status as Agreement["status"], accepted_at: value.accepted_at ? String(value.accepted_at) : null, date: String(value.created_at) }) as Agreement;
const toReview = (value: Record<string, unknown>, userId: string): Review => ({ ...value, reviewer_id: alias(value.reviewer_id, userId), reviewed_user_id: alias(value.reviewed_user_id, userId), rating: Number(value.rating), verification_status: value.verification_status as Review["verification_status"], blockchain_transaction: value.blockchain_transaction as string | null, date: String(value.created_at) }) as Review;

class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); } }

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/backend/${path}`, { ...init, headers: { "Content-Type": "application/json", ...init?.headers } });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(data.error ?? "Request failed.", response.status);
  return data as T;
}

// Looks up other users' display names from their public profiles; a failed lookup keeps the short-ID fallback.
async function loadDisplayNames(ids: string[]) {
  const entries = await Promise.all([...new Set(ids)].map(async (id) => {
    try { return [id, (await api<{ display_name: string }>(`profiles/${id}`)).display_name] as const; } catch { return null; }
  }));
  rememberDisplayNames(Object.fromEntries(entries.filter((entry) => entry !== null)));
}

export function PreviewProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [state, setState] = useState<State>({ currentUserId: "", agreements: [], reviews: [], profile: emptyProfile, loading: true, error: null });
  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const [me, agreements, received, given] = await Promise.all([
        api<{ user: { id: string }; profile: Profile }>("me"),
        api<Record<string, unknown>[]>("agreements"),
        api<Record<string, unknown>[]>("reviews?scope=received"),
        api<Record<string, unknown>[]>("reviews?scope=given"),
      ]);
      const reviews = [...received, ...given].map((review) => toReview(review, me.user.id)).filter((review, index, all) => all.findIndex((other) => other.id === review.id) === index);
      const otherIds = [...agreements.flatMap((a) => [a.creator_id, a.participant_id]), ...received.map((r) => r.reviewer_id), ...given.map((r) => r.reviewed_user_id)].map(String).filter((id) => id !== me.user.id);
      await loadDisplayNames(otherIds);
      setState({ currentUserId: me.user.id, profile: { ...me.profile, wallet_address: me.profile.wallet_address ?? "" }, agreements: agreements.map((agreement) => toAgreement(agreement, me.user.id)), reviews, loading: false, error: null });
    } catch (error) {
      // Expired or invalid session: send the user back to log in.
      if (error instanceof ApiError && error.status === 401) {
        router.replace(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
        return;
      }
      setState((s) => ({ ...s, loading: false, error: error instanceof Error ? error.message : "Could not load your workspace." }));
    }
  }, [router]);
  useEffect(() => { void reload(); }, [reload]);
  async function createAgreement(input: Pick<Agreement, "title" | "description" | "participant_id">) {
    const agreement = await api<Record<string, unknown>>("agreements", { method: "POST", body: JSON.stringify(input) });
    await loadDisplayNames([String(agreement.participant_id)]);
    const mapped = toAgreement(agreement, state.currentUserId); setState((s) => ({ ...s, agreements: [mapped, ...s.agreements] })); return mapped.id;
  }
  async function acceptAgreement(id: string) {
    const agreement = await api<Record<string, unknown>>(`agreements/${id}/accept`, { method: "POST" });
    const mapped = toAgreement(agreement, state.currentUserId); setState((s) => ({ ...s, agreements: s.agreements.map((item) => item.id === id ? mapped : item) }));
  }
  async function completeAgreement(id: string) {
    const agreement = await api<Record<string, unknown>>(`agreements/${id}/complete`, { method: "POST" });
    const mapped = toAgreement(agreement, state.currentUserId); setState((s) => ({ ...s, agreements: s.agreements.map((item) => item.id === id ? mapped : item) }));
  }
  async function addReview(agreementId: string, rating: number, review_text: string) {
    const review = await api<Record<string, unknown>>("reviews", { method: "POST", body: JSON.stringify({ agreement_id: agreementId, rating, review_text }) });
    setState((s) => ({ ...s, reviews: [toReview(review, state.currentUserId), ...s.reviews] }));
  }
  async function saveProfile(profile: Profile) {
    const saved = await api<Profile>(`profiles/${state.currentUserId}`, { method: "PUT", body: JSON.stringify({ ...profile, wallet_address: profile.wallet_address || null }) });
    setState((s) => ({ ...s, profile: { ...saved, wallet_address: saved.wallet_address ?? "" } }));
  }
  // Looks up another member's display name by user ID; null when no such member exists.
  // Stable identity so components can use it as an effect dependency.
  const findMember = useCallback(async (id: string) => {
    try {
      const name = (await api<{ display_name: string }>(`profiles/${encodeURIComponent(id)}`)).display_name;
      rememberDisplayNames({ [id]: name });
      return name;
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  }, []);
  return <Context.Provider value={{ ...state, reload, createAgreement, acceptAgreement, completeAgreement, addReview, saveProfile, findMember }}>{children}</Context.Provider>;
}
export function usePreview() { const value = useContext(Context); if (!value) throw new Error("Workspace provider is required"); return value; }
