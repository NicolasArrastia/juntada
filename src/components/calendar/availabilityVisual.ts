import type { CombinationKind } from "../../types";

export const KIND_FILL_CLASS: Record<CombinationKind, string> = {
  free: "fill-free",
  maybe: "fill-maybe",
  hard: "fill-hard",
  mixed: "fill-mixed",
  blocked: "fill-blocked",
  none: "fill-none",
};

export function kindFillClass(kind: CombinationKind): string {
  return KIND_FILL_CLASS[kind];
}
