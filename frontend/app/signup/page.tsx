import type { Metadata } from "next";
import AuthScreen from "../components/auth-screen";
import { safeNextPath } from "../lib/safe-next";

export const metadata: Metadata = { title: "Sign up" };

export default async function SignupPage({ searchParams }: PageProps<"/signup">) {
  const { next } = await searchParams;
  return <AuthScreen mode="signup" next={safeNextPath(next)} />;
}
