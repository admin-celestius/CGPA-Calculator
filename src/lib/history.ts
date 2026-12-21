import { deflateSync, inflateSync, strFromU8, strToU8 } from "fflate";

export type Subject = { name: string; credits: number; grade: string };
export type CalculatorInputs = { name: string; subjects: Subject[]; previousCGPA: number };
export type HistoryEntry = CalculatorInputs & {
  id: string;
  savedAt: string;
  result: { sgpa: number; cgpa: number };
};
export const HISTORY_KEY = "celestius-gpa-history";
const grades = ["", "O", "A+", "A", "B+", "B", "C", "RE"];
const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);
const finite = (value: unknown): value is number => typeof value === "number" && Number.isFinite(value);

export function parseInputs(value: unknown): CalculatorInputs {
  if (!record(value) || typeof value.name !== "string" || !finite(value.previousCGPA) ||
      !Array.isArray(value.subjects)) throw new Error("Invalid calculator inputs");
  const subjects = value.subjects.map((subject: unknown) => {
    if (!record(subject) || typeof subject.name !== "string" || !finite(subject.credits) ||
        typeof subject.grade !== "string" || !grades.includes(subject.grade)) {
      throw new Error("Invalid subject");
    }
    return { name: subject.name, credits: subject.credits, grade: subject.grade };
  });
  return { name: value.name, previousCGPA: value.previousCGPA, subjects };
}

export function parseHistory(value: unknown): HistoryEntry[] {
  if (!record(value) || value.version !== 1 || !Array.isArray(value.entries)) {
    throw new Error("Invalid or unsupported history file");
  }
  return value.entries.map((entry: unknown) => {
    const inputs = parseInputs(entry);
    if (!record(entry) || typeof entry.id !== "string" || !entry.id.trim() ||
        typeof entry.savedAt !== "string" || !Number.isFinite(Date.parse(entry.savedAt)) ||
        !record(entry.result) || !finite(entry.result.sgpa) || !finite(entry.result.cgpa)) {
      throw new Error("Invalid history entry");
    }
    return { ...inputs, id: entry.id, savedAt: entry.savedAt,
      result: { sgpa: entry.result.sgpa, cgpa: entry.result.cgpa } };
  });
}

export function mergeHistory(existing: HistoryEntry[], incoming: HistoryEntry[]): HistoryEntry[] {
  const entries = new Map<string, HistoryEntry>();
  // Existing entries win when an imported ID is already present.
  for (const entry of [...existing, ...incoming]) {
    if (!entries.has(entry.id)) entries.set(entry.id, entry);
  }
  return [...entries.values()].sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt)).slice(0, 20);
}

export function serializeHistory(entries: HistoryEntry[]) {
  return JSON.stringify({ version: 1, entries }, null, 2);
}

// Share links hold [name, previousCGPA, [subject, credits, gradeIndex], ...] as
// deflated base64url. Reordering `grades` would change what old links mean.
const SHARE = "#s=";
const LEGACY_SHARE = "#calculator=";

export function inputsFromHash(hash: string): CalculatorInputs | null {
  if (hash.startsWith(SHARE)) {
    const binary = atob(hash.slice(SHARE.length).replace(/-/g, "+").replace(/_/g, "/"));
    const packed = Uint8Array.from(binary, (char) => char.charCodeAt(0));
    // A fixed output buffer stops a crafted link from expanding without limit.
    const json = strFromU8(inflateSync(packed, { out: new Uint8Array(100_000) }));
    const value: unknown = JSON.parse(json);
    if (!Array.isArray(value)) throw new Error("Invalid share link");
    const [name, previousCGPA, ...rows] = value;
    return parseInputs({ name, previousCGPA, subjects: rows.map((row: unknown) => {
      if (!Array.isArray(row)) throw new Error("Invalid share link");
      return { name: row[0], credits: row[1], grade: grades[row[2]] };
    }) });
  }
  // Links shared before compression was added.
  if (!hash.startsWith(LEGACY_SHARE)) return null;
  const value: unknown = JSON.parse(decodeURIComponent(hash.slice(LEGACY_SHARE.length)));
  if (!record(value) || value.version !== 1) throw new Error("Invalid share link");
  return parseInputs(value);
}

export function inputsToHash({ name, previousCGPA, subjects }: CalculatorInputs) {
  const rows = subjects.map((subject) => [subject.name, subject.credits, grades.indexOf(subject.grade)]);
  const packed = deflateSync(strToU8(JSON.stringify([name, previousCGPA, ...rows])), { level: 9 });
  const base64 = btoa(String.fromCharCode(...packed));
  return SHARE + base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
