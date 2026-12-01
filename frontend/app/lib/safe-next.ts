/**
 * Returns a same-site path to continue to after login, or the dashboard.
 * Rejects absolute and protocol-relative URLs so `?next=` cannot become an open redirect.
 */
export function safeNextPath(value: unknown, fallback = "/dashboard") {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  try {
    const url = new URL(value, "http://trustlayer.local");
    return url.origin === "http://trustlayer.local" ? `${url.pathname}${url.search}` : fallback;
  } catch {
    return fallback;
  }
}
