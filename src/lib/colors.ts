export const PERSON_COLORS = [
  "#FF9B7D",
  "#A79BFF",
  "#62C7A9",
  "#EFBE56",
  "#EE93B5",
  "#86BFE3",
  "#B9D35E",
] as const;

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export function isHexColor(value: unknown): value is string {
  return typeof value === "string" && HEX_COLOR_RE.test(value);
}

export function nextPersonColor(people: Array<{ color: string }>): string {
  const used = new Set(people.map((person) => person.color.toLowerCase()));
  const available = PERSON_COLORS.find(
    (color) => !used.has(color.toLowerCase()),
  );
  if (available) return available;
  return PERSON_COLORS[people.length % PERSON_COLORS.length]!;
}
