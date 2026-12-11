import { useEffect, useState } from "react";
import { clearImportHash, parseImportHash } from "../lib/share";

export type ImportRoute =
  | { kind: "none" }
  | { kind: "invalid" }
  | { kind: "import"; code: string };

function readRoute(): ImportRoute {
  if (typeof window === "undefined") return { kind: "none" };
  return parseImportHash(window.location.hash);
}

export function useImportRoute() {
  const [route, setRoute] = useState<ImportRoute>(readRoute);

  useEffect(() => {
    const handleHashChange = () => setRoute(readRoute());
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  const dismiss = () => {
    clearImportHash();
    setRoute({ kind: "none" });
  };

  return { route, dismiss };
}
