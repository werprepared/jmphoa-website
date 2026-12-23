import { localDateKey } from "@/lib/format";

const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];

function key(year: number, month: number, day: number) {
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** A date written in a document title ("2026- 9-15 ...", "6/25/2026", "December, 2026"), as YYYY-MM-DD. */
export function dateFromTitle(title: string): string | null {
  const iso = title.match(/\b(20\d{2})-\s*(\d{1,2})-\s*(\d{1,2})\b/);
  if (iso) return key(+iso[1], +iso[2], +iso[3]);

  const slashed = title.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);
  if (slashed) return key(+slashed[3], +slashed[1], +slashed[2]);

  const named = title.match(new RegExp(`\\b(${MONTHS.join("|")})\\b,?\\s*(?:(\\d{1,2})(?:st|nd|rd|th)?,?\\s+)?(20\\d{2})\\b`, "i"));
  if (named) return key(+named[3], MONTHS.indexOf(named[1].toLowerCase()) + 1, named[2] ? +named[2] : 1);

  return null;
}

/** Newest first: by the date in the title, or the upload date when the title has none. */
export function newestFirst<T extends { title: string; createdAt: Date }>(documents: T[]): T[] {
  const dateOf = (d: T) => dateFromTitle(d.title) ?? localDateKey(d.createdAt);
  return [...documents].sort((a, b) => dateOf(b).localeCompare(dateOf(a)) || b.createdAt.getTime() - a.createdAt.getTime());
}
