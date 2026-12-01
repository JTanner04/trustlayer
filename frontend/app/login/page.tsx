import type { Metadata } from "next";
import AuthScreen from "../components/auth-screen";
import { safeNextPath } from "../lib/safe-next";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return <AuthScreen mode="login" next={safeNextPath(next)} />;
}
