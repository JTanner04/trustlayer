// API paths and methods the browser may reach through /api/backend/*. Anything else is rejected.
export function isAllowedBackendRequest(path: string[], method: string) {
  const value = path.join("/");
  return (
    (method === "GET" && (value === "me" || value === "agreements" || value === "reviews")) ||
    (method === "POST" && (value === "agreements" || value === "reviews")) ||
    (method === "GET" && /^agreements\/[^/]+$/.test(value)) ||
    ((method === "GET" || method === "PUT") && /^profiles\/[^/]+$/.test(value)) ||
    (method === "POST" && /^agreements\/[^/]+\/(accept|complete)$/.test(value)) ||
    (method === "GET" && /^reviews\/[^/]+\/verification$/.test(value))
  );
}
