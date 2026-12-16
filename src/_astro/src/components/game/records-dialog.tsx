import { type FocusEvent, useState } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import type { EntityRecordView } from '@/api/types.ts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFocusTrap } from '@/hooks/use-focus-trap';

const ROW_HEIGHT = 41;

type RecordRowProps = { records: readonly EntityRecordView[] };

function RecordRow({
  index,
  records,
  style,
  ariaAttributes,
}: RowComponentProps<RecordRowProps>) {
  const record = records[index];
  if (record === undefined) return null;
  return (
    <li
      {...ariaAttributes}
      style={style}
      className={`flex flex-wrap items-baseline gap-2 px-3 py-2 text-sm ${
        index === records.length - 1 ? '' : 'border-b'
      }`}
    >
      <span className="rounded border px-1.5 py-0.5 text-[11px] uppercase tracking-wide text-muted-foreground">
        {record.kind}
      </span>
      <span className="font-mono text-xs">{record.id}</span>
      {record.label === undefined ? null : (
        <span className="text-muted-foreground">{record.label}</span>
      )}
      {record.detail === undefined ? null : (
        <span className="text-xs text-muted-foreground">{record.detail}</span>
      )}
      <Button
        size="sm"
        variant="outline"
        className="ml-auto"
        onClick={() => {
          void navigator.clipboard?.writeText(record.id);
        }}
      >
        Copy id
      </Button>
    </li>
  );
}

function recordKey(index: number, data: RecordRowProps): string {
  const record = data.records[index];
  return record === undefined ? String(index) : `${record.kind}:${record.id}`;
}

// @lat: [[web-client#Web client#Components#Records dialog]]
export function RecordsDialog({
  open,
  records,
  onClose,
}: {
  open: boolean;
  records: readonly EntityRecordView[];
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open);
  const listRef = useListRef(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('');
  const needle = query.trim().toLowerCase();
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: ROW_HEIGHT,
    key: `${kind}:${needle}`,
  });
  if (!open) return null;
  const kinds = [...new Set(records.map((record) => record.kind))].sort();
  const shown = records
    .filter(
      (record) =>
        (kind === '' || record.kind === kind) &&
        (needle === '' ||
          record.id.toLowerCase().includes(needle) ||
          (record.label ?? '').toLowerCase().includes(needle)),
    )
    .slice(0, 400);
  const keepFocusedRowVisible = (event: FocusEvent<HTMLElement>): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const position = target
      .closest('[aria-posinset]')
      ?.getAttribute('aria-posinset');
    if (position === null || position === undefined) return;
    const index = Number(position) - 1;
    if (Number.isInteger(index) && index >= 0) {
      listRef.current?.scrollToRow({ index });
    }
  };
  return (
    <div className="fixed inset-0 z-50 bg-black/30 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Farm records"
        className="mx-auto mt-12 flex max-h-[80vh] w-full max-w-3xl flex-col rounded-xl border bg-background p-4 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Farm records</h2>
            <p className="text-sm text-muted-foreground">
              Every id the farm knows about, for forms that ask for one.
            </p>
          </div>
          <Button size="sm" variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Input
            className="w-64"
            aria-label="Search records"
            placeholder="Search records"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            aria-label="Record kind"
            className="rounded border bg-background px-2 py-1 text-sm"
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            <option value="">All kinds</option>
            {kinds.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
          <span className="self-center text-xs text-muted-foreground">
            {shown.length} of {records.length}
          </span>
        </div>
        <List
          tagName="ul"
          className="mt-2 min-h-0 flex-1 rounded border"
          rowCount={shown.length}
          rowHeight={rowHeight}
          rowComponent={RecordRow}
          rowProps={{ records: shown }}
          rowKey={recordKey}
          defaultHeight={320}
          overscanCount={4}
          listRef={listRef}
          onFocus={keepFocusedRowVisible}
        >
          {shown.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-muted-foreground">
              No matching records.
            </li>
          ) : null}
        </List>
      </div>
    </div>
  );
}
