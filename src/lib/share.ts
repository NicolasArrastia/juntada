import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";
import type { Person, SharedCalendar } from "../types";
import { sanitizeSharedCalendar } from "./validation";

const MAX_CODE_LENGTH = 64_000;

export type ShareDecodeError =
  | "empty"
  | "too-large"
  | "invalid"
  | "unsupported";

export type ShareDecodeResult =
  | { ok: true; calendar: SharedCalendar }
  | { ok: false; error: ShareDecodeError };

export interface ShareOptions {
  /** Include activity titles. The calendar name is always shared. */
  includeTitles: boolean;
  name?: string;
}

export function buildSharedCalendar(
  person: Person,
  options: ShareOptions,
): SharedCalendar {
  const includeTitles = options.includeTitles;
  const sharedName = (
    options.name?.trim() ||
    person.name.trim() ||
    "Calendario"
  ).slice(0, 40);

  return {
    v: 1,
    id: person.originId,
    name: sharedName,
    events: person.events.map((event) => ({
      ...(includeTitles && event.title?.trim()
        ? { title: event.title.trim().slice(0, 80) }
        : {}),
      status: event.status,
      schedule: event.schedule,
    })),
  };
}

export function encodeSharedCalendar(
  person: Person,
  options: ShareOptions,
): string {
  const payload = buildSharedCalendar(person, options);
  return compressToEncodedURIComponent(JSON.stringify(payload));
}

export function decodeSharedCalendar(code: string): ShareDecodeResult {
  const trimmed = code.trim();
  if (!trimmed) return { ok: false, error: "empty" };
  if (trimmed.length > MAX_CODE_LENGTH) return { ok: false, error: "too-large" };

  let json: string;
  try {
    json = decompressFromEncodedURIComponent(trimmed);
  } catch {
    return { ok: false, error: "invalid" };
  }
  if (!json) return { ok: false, error: "invalid" };

  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, error: "invalid" };
  }

  if (
    typeof parsed === "object" &&
    parsed !== null &&
    "v" in parsed &&
    (parsed as { v?: unknown }).v !== 1
  ) {
    return { ok: false, error: "unsupported" };
  }

  if (
    typeof parsed === "object" &&
    parsed !== null &&
    "events" in parsed &&
    Array.isArray((parsed as { events?: unknown }).events) &&
    (parsed as { events: unknown[] }).events.length > 300
  ) {
    return { ok: false, error: "too-large" };
  }

  const calendar = sanitizeSharedCalendar(parsed);
  if (!calendar) return { ok: false, error: "invalid" };
  return { ok: true, calendar };
}

export function buildShareUrl(code: string): string {
  const base =
    typeof window !== "undefined"
      ? `${window.location.origin}${window.location.pathname}${window.location.search}`
      : "";
  return `${base.replace(/#.*$/, "")}#/importar?c=${encodeURIComponent(code)}`;
}

export type ImportHashResult =
  | { kind: "import"; code: string }
  | { kind: "none" }
  | { kind: "invalid" };

export function parseImportHash(hash: string): ImportHashResult {
  const clean = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!clean.startsWith("/importar")) return { kind: "none" };
  const queryStart = clean.indexOf("?");
  if (queryStart === -1) return { kind: "invalid" };
  const query = clean.slice(queryStart + 1);
  const rawMatch = /(?:^|&)(?:c|code)=([^&]*)/.exec(query);
  if (!rawMatch?.[1]) return { kind: "invalid" };
  let code = rawMatch[1];
  try {
    code = decodeURIComponent(code);
  } catch {
    return { kind: "invalid" };
  }
  if (!code.trim()) return { kind: "invalid" };
  return { kind: "import", code };
}

export function clearImportHash(): void {
  if (typeof window === "undefined") return;
  window.history.replaceState(
    null,
    "",
    `${window.location.pathname}${window.location.search}`,
  );
}

export function decodeErrorMessage(error: ShareDecodeError): string {
  switch (error) {
    case "empty":
      return "El link no tiene datos para importar.";
    case "too-large":
      return "Este calendario es demasiado grande para abrirlo desde un link.";
    case "unsupported":
      return "Este link fue creado con una versión más nueva de Juntada?.";
    case "invalid":
    default:
      return "No pudimos leer este link. Puede estar incompleto o dañado.";
  }
}
