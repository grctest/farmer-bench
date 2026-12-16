import type { FocusEvent, ReactNode } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';

// @lat: [[web-client#Web client#Components#Evidence Drawer]]
/** How a value reached the drawer: from the run, from a person, or nowhere. */
export type EvidenceProvenance =
  | 'produced by run'
  | 'supplied by hand'
  | 'not published';

export interface EvidenceRow {
  readonly label: string;
  readonly value: string;
  /** Tags a reading as measured, estimated or settled instead of blending them. */
  readonly basis?: 'measured' | 'estimated' | 'settled';
}

export interface EvidenceSection {
  readonly heading: string;
  readonly rows?: readonly EvidenceRow[];
  /** Free content when the evidence is a table or a receipt, not label/value. */
  readonly body?: ReactNode;
  readonly note?: string;
}

/** Lists longer than this window their rows; shorter ones stay in flow. */
const VIRTUALIZE_AT = 50;
const ROW_HEIGHT = 26;
const ID_ROW_HEIGHT = 34;

type EvidenceRowsProps = { rows: readonly EvidenceRow[] };

function EvidenceRowCell({
  index,
  rows,
  style,
  ariaAttributes,
}: RowComponentProps<EvidenceRowsProps>) {
  const row = rows[index];
  if (row === undefined) return null;
  return (
    <div
      {...ariaAttributes}
      style={style}
      className="grid grid-cols-2 gap-x-3 px-1 text-xs"
    >
      <dt className="text-muted-foreground">{row.label}</dt>
      <dd className="flex items-baseline justify-end gap-1 text-right tabular-nums">
        <span className="break-all">{row.value}</span>
        {row.basis === undefined ? null : (
          <span className="text-[10px] uppercase text-muted-foreground">
            {row.basis}
          </span>
        )}
      </dd>
    </div>
  );
}

function evidenceRowKey(index: number, data: EvidenceRowsProps): string {
  const row = data.rows[index];
  return row === undefined ? String(index) : `${row.label}:${index}`;
}

export function EvidenceRows({
  rows,
}: {
  readonly rows: readonly EvidenceRow[];
}) {
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: ROW_HEIGHT,
    key: rows.length,
  });
  if (rows.length <= VIRTUALIZE_AT) {
    return (
      <dl className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
        {rows.map((row, index) => (
          <div key={`${row.label}-${index}`} className="contents">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="flex items-baseline justify-end gap-1 text-right tabular-nums">
              <span className="break-all">{row.value}</span>
              {row.basis === undefined ? null : (
                <span className="text-[10px] uppercase text-muted-foreground">
                  {row.basis}
                </span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    );
  }
  return (
    <List
      tagName="dl"
      className="max-h-80 rounded border"
      rowCount={rows.length}
      rowHeight={rowHeight}
      rowComponent={EvidenceRowCell}
      rowProps={{ rows }}
      rowKey={evidenceRowKey}
      defaultHeight={320}
      overscanCount={4}
    />
  );
}

type EvidenceIdsProps = { ids: readonly string[] };

function EvidenceIdRow({
  index,
  ids,
  style,
  ariaAttributes,
}: RowComponentProps<EvidenceIdsProps>) {
  const id = ids[index];
  if (id === undefined) return null;
  return (
    <li
      {...ariaAttributes}
      style={style}
      className="flex items-center gap-2 rounded border px-2 py-1 font-mono text-xs"
    >
      <span className="min-w-0 flex-1 break-all">{id}</span>
      <Button
        size="sm"
        variant="outline"
        aria-label={`Copy id ${id}`}
        onClick={() => {
          void navigator.clipboard?.writeText(id);
        }}
      >
        Copy
      </Button>
    </li>
  );
}

function evidenceIdKey(index: number, data: EvidenceIdsProps): string {
  return data.ids[index] ?? String(index);
}

export function EvidenceIds({ ids }: { readonly ids: readonly string[] }) {
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: ID_ROW_HEIGHT,
    key: ids.length,
  });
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
  if (ids.length <= VIRTUALIZE_AT) {
    return (
      <ul className="space-y-1">
        {ids.map((id) => (
          <li
            key={id}
            className="flex items-center gap-2 rounded border px-2 py-1 font-mono text-xs"
          >
            <span className="min-w-0 flex-1 break-all">{id}</span>
            <Button
              size="sm"
              variant="outline"
              aria-label={`Copy id ${id}`}
              onClick={() => {
                void navigator.clipboard?.writeText(id);
              }}
            >
              Copy
            </Button>
          </li>
        ))}
      </ul>
    );
  }
  return (
    <List
      tagName="ul"
      className="max-h-80"
      rowCount={ids.length}
      rowHeight={rowHeight}
      rowComponent={EvidenceIdRow}
      rowProps={{ ids }}
      rowKey={evidenceIdKey}
      defaultHeight={256}
      overscanCount={4}
      listRef={listRef}
      onFocus={keepFocusedRowVisible}
    />
  );
}

/**
 * One side sheet for every evidence surface: stacked sections, a provenance
 * chip, copyable ids one layer down and an honest unavailable row. Callers
 * pass only what the engine or run record published; the drawer never derives
 * a value of its own.
 */
export function EvidenceDrawer({
  open,
  onOpenChange,
  title,
  subtitle,
  provenance,
  sections,
  ids = [],
  unavailable,
}: {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly title: string;
  readonly subtitle?: string;
  readonly provenance?: EvidenceProvenance;
  readonly sections: readonly EvidenceSection[];
  readonly ids?: readonly string[];
  readonly unavailable?: { readonly what: string; readonly reason: string };
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full sm:max-w-md">
        <SheetHeader>
          <SheetTitle>{title}</SheetTitle>
          {subtitle === undefined ? null : (
            <SheetDescription>{subtitle}</SheetDescription>
          )}
          {provenance === undefined ? null : (
            <Badge
              variant={provenance === 'not published' ? 'outline' : 'secondary'}
              className="w-fit"
            >
              {provenance}
            </Badge>
          )}
        </SheetHeader>
        <div className="flex-1 space-y-4 overflow-auto px-6 pb-6">
          {sections.map((section) => (
            <section key={section.heading} className="space-y-1.5">
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                {section.heading}
              </h3>
              {section.rows === undefined ||
              section.rows.length === 0 ? null : (
                <EvidenceRows rows={section.rows} />
              )}
              {section.body}
              {section.note === undefined ? null : (
                <p className="text-[11px] text-muted-foreground">
                  {section.note}
                </p>
              )}
            </section>
          ))}
          {unavailable === undefined ? null : (
            <section className="space-y-1 rounded border border-dashed px-2 py-1.5">
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Unavailable
              </h3>
              <p className="text-xs">
                <span className="font-medium">{unavailable.what}</span>{' '}
                <span className="text-muted-foreground">
                  - {unavailable.reason}
                </span>
              </p>
            </section>
          )}
          {ids.length === 0 ? null : (
            <section className="space-y-1">
              <h3 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Ids
              </h3>
              <EvidenceIds ids={ids} />
            </section>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
