import { take, uniqueBy } from 'remeda';
import type { JsonValue } from 'type-fest';
import type { EntityRecordView } from '@/api/types.ts';

// @lat: [[web-client#Web client#Game logic#Office links]]
export interface MentionSource {
  readonly source: string;
  readonly text: string;
}

function textOf(record: EntityRecordView): string {
  return `${record.id} ${record.label ?? ''} ${JSON.stringify(record.fields ?? {})}`;
}

/** Records that reference the selected id (or whose id the selection references). */
export function relatedRecords(
  records: readonly EntityRecordView[],
  selected: EntityRecordView,
  limit = 24,
): EntityRecordView[] {
  const selectedText = textOf(selected);
  const selectedLinks = new Set(selected.links ?? []);
  const related: EntityRecordView[] = [];
  for (const record of records) {
    if (record.kind === selected.kind && record.id === selected.id) continue;
    const sharesId =
      selectedLinks.has(record.id) ||
      (record.links ?? []).includes(selected.id) ||
      selectedText.includes(record.id) ||
      textOf(record).includes(selected.id);
    if (!sharesId) continue;
    related.push(record);
    if (related.length >= limit) break;
  }
  return related;
}

/** Journal/inbox/alert lines that mention the selected record id. */
export function recordMentions(
  selected: EntityRecordView,
  sources: readonly MentionSource[],
  limit = 12,
): MentionSource[] {
  const needle = selected.id.toLowerCase();
  return sources
    .filter((source) => source.text.toLowerCase().includes(needle))
    .slice(0, limit);
}

export interface LinkedRecord {
  readonly kind: string;
  readonly id: string;
}

/** Record ids mentioned by a journal entry's stored tool calls. */
export function linkedRecordsFromCalls(
  calls: string | undefined,
  records: readonly EntityRecordView[],
  limit = 6,
): LinkedRecord[] {
  if (calls === undefined) return [];
  let parsed: JsonValue;
  try {
    parsed = JSON.parse(calls);
  } catch {
    return [];
  }
  const kindById = new Map<string, string>();
  for (const record of records) {
    if (!kindById.has(record.id)) kindById.set(record.id, record.kind);
  }
  const found: LinkedRecord[] = [];
  const visit = (value: unknown): void => {
    if (typeof value === 'string') {
      const kind = kindById.get(value);
      if (kind === undefined) return;
      found.push({ kind, id: value });
      return;
    }
    if (Array.isArray(value)) {
      for (const entry of value) visit(entry);
      return;
    }
    if (typeof value === 'object' && value !== null) {
      for (const entry of Object.values(value)) visit(entry);
    }
  };
  visit(parsed);
  return take(
    uniqueBy(found, (record) => record.id),
    limit,
  );
}

/** Record ids mentioned in free text (inbox text, raw payloads, details). */
export function linkedRecordsFromText(
  text: string | undefined,
  records: readonly EntityRecordView[],
  limit = 6,
): LinkedRecord[] {
  if (text === undefined || text.length === 0) return [];
  const out: LinkedRecord[] = [];
  const seen = new Set<string>();
  for (const record of records) {
    if (out.length >= limit) break;
    if (seen.has(record.id) || !text.includes(record.id)) continue;
    seen.add(record.id);
    out.push({ kind: record.kind, id: record.id });
  }
  return out;
}
