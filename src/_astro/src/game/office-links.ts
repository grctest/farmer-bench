import type { EntityRecordView } from '@/api/types.ts';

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
  const related: EntityRecordView[] = [];
  for (const record of records) {
    if (record.kind === selected.kind && record.id === selected.id) continue;
    const sharesId =
      selectedText.includes(record.id) || textOf(record).includes(selected.id);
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
