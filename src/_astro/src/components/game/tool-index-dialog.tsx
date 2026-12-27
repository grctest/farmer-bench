import { type FocusEvent, useState } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import type { GameActionView } from '@/game/types';
import { toolLabel } from '@/game/tool-labels';
import { useFocusTrap } from '@/hooks/use-focus-trap';

const ROW_HEIGHT = 68;

type ToolRowProps = {
  actions: readonly GameActionView[];
  onChoose: (action: GameActionView) => void;
};

function ToolRow({
  index,
  actions,
  onChoose,
  style,
  ariaAttributes,
}: RowComponentProps<ToolRowProps>) {
  const action = actions[index];
  if (action === undefined) return null;
  return (
    <li
      {...ariaAttributes}
      style={style}
      className={index === actions.length - 1 ? '' : 'border-b'}
    >
      <button
        type="button"
        onClick={() => onChoose(action)}
        className="flex min-h-11 w-full flex-wrap items-baseline gap-2 px-3 py-2 text-left text-sm hover:bg-muted"
      >
        <span className="font-medium">{action.label}</span>
        <span className="rounded border px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
          {toolLabel(action.toolName)}
        </span>
        <span className="text-[11px] uppercase tracking-wide text-muted-foreground">
          {action.domain ?? 'other'}
        </span>
        <span className="ml-auto text-xs text-muted-foreground">
          {action.inputs.length} field
          {action.inputs.length === 1 ? '' : 's'}
        </span>
      </button>
      <p className="line-clamp-2 px-3 pb-2 text-xs text-muted-foreground">
        {action.description}
      </p>
    </li>
  );
}

function toolKey(index: number, data: ToolRowProps): string {
  return data.actions[index]?.id ?? String(index);
}

// @lat: [[web-client#Web client#Components#Tool index dialog]]
export function ToolIndexDialog({
  open,
  actions,
  onChoose,
  onClose,
}: {
  open: boolean;
  actions: readonly GameActionView[];
  onChoose: (action: GameActionView) => void;
  onClose: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(open, onClose);
  const listRef = useListRef(null);
  const [query, setQuery] = useState('');
  const [domain, setDomain] = useState('');
  const [guidedOnly, setGuidedOnly] = useState(false);
  const needle = query.trim().toLowerCase();
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: ROW_HEIGHT,
    key: `${domain}:${guidedOnly}:${needle}`,
  });
  if (!open) return null;
  const domains = [
    ...new Set(actions.map((action) => action.domain ?? 'other')),
  ].sort();
  const matched = actions
    .filter(
      (action) =>
        (!guidedOnly || !action.id.startsWith('tool:')) &&
        (domain === '' || (action.domain ?? 'other') === domain) &&
        (needle === '' ||
          action.label.toLowerCase().includes(needle) ||
          action.toolName.toLowerCase().includes(needle) ||
          action.description.toLowerCase().includes(needle)),
    )
    .sort(
      (left, right) =>
        (left.domain ?? 'other').localeCompare(right.domain ?? 'other') ||
        left.label.localeCompare(right.label),
    );
  const shown = matched.slice(0, 200);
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
        aria-label="All farm tools"
        className="mx-auto mt-12 flex max-h-[80vh] w-full max-w-3xl flex-col rounded-xl border bg-background p-4 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">All farm tools</h2>
            <p className="text-sm text-muted-foreground">
              Every tool available in this phase, not just the guided chores.
            </p>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="min-h-11 min-w-11"
            onClick={onClose}
          >
            Close
          </Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Input
            className="w-64"
            aria-label="Search tools"
            placeholder="Search tools"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <select
            aria-label="Tool domain"
            className="rounded border bg-background px-2 py-1 text-sm"
            value={domain}
            onChange={(event) => setDomain(event.target.value)}
          >
            <option value="">All domains</option>
            {domains.map((entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-1 self-center text-xs">
            <input
              type="checkbox"
              checked={guidedOnly}
              onChange={(event) => setGuidedOnly(event.target.checked)}
            />
            Guided chores only
          </label>
          <span className="self-center text-xs text-muted-foreground">
            {shown.length} of {matched.length} shown
            {matched.length > shown.length ? ' · search to narrow' : ''}
          </span>
        </div>
        <List
          tagName="ul"
          className="mt-2 min-h-0 flex-1 rounded border"
          rowCount={shown.length}
          rowHeight={rowHeight}
          rowComponent={ToolRow}
          rowProps={{ actions: shown, onChoose }}
          rowKey={toolKey}
          defaultHeight={320}
          overscanCount={4}
          listRef={listRef}
          onFocus={keepFocusedRowVisible}
        >
          {shown.length === 0 ? (
            <li className="px-3 py-8 text-center text-sm text-muted-foreground">
              No matching tools.
            </li>
          ) : null}
        </List>
      </div>
    </div>
  );
}
