import { WorkspaceSkeleton } from "../components/workspace/ui";

// Shown inside the workspace shell while the next page is prepared on the server.
export default function Loading() {
  return <WorkspaceSkeleton />;
}
