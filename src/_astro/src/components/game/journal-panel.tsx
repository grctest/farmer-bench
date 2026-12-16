import { type FocusEvent, useState } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import { isDefined } from 'remeda';
import type {
  EntityRecordView,
  InboxEntryView,
  SessionDetail,
  TurnContext,
  TurnResultView,
} from '@/api/types.ts';
import { AlertRow, Receipt } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { orderAlerts } from '@/game/alert-order';
import { asRecord, summaryOf } from '@/game/format.ts';
import {
  explainCode,
  type JournalEntry,
  toolCategory,
} from '@/game/language.ts';
import {
  linkedRecordsFromCalls,
  linkedRecordsFromText,
} from '@/game/office-links';
import { money, shortHash, titleCase } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Farm journal]]
type Tab = 'turns' | 'inbox' | 'alerts' | 'deadlines' | 'notices';
type Filter = 'all' | 'crops' | 'animals' | 'money';

/** Lists longer than this window their rows; shorter ones stay in flow. */
const VIRTUALIZE_AT = 50;
const TURN_ROW_HEIGHT = 72;
const INBOX_ROW_HEIGHT = 72;

type EntityLink = { readonly kind: string; readonly id: string };

export function JournalPanel({
  context,
  detail,
  lastResult,
  journal,
  devMode,
  onOpenRecord,
  onOpenTool,
}: {
  context: TurnContext | undefined;
  detail: SessionDetail | undefined;
  lastResult: TurnResultView | undefined;
  journal: readonly JournalEntry[];
  devMode: boolean;
  onOpenRecord?: (kind: string, id: string) => void;
  onOpenTool?: (tool: string) => void;
}) {
  const [tab, setTab] = useState<Tab>('turns');
  const [filter, setFilter] = useState<Filter>('all');
  const [highlightId, setHighlightId] = useState<string | undefined>();
  const matches = (category: string): boolean =>
    filter === 'all' || category === filter;
  const inbox = (detail?.inbox ?? []).filter((entry) =>
    matches(toolCategory(entry.tool)),
  );
  const alerts = (context?.alerts ?? []).filter((alert) =>
    matches(toolCategory(summaryOf(alert))),
  );
  const deadlines = (context?.deadlines ?? []).filter((deadline) =>
    matches(toolCategory(String(asRecord(deadline)['kind'] ?? ''))),
  );
  const entries = journal.filter((entry) => matches(entry.category));
  const counts: Record<Tab, number> = {
    turns: journal.length,
    inbox: detail?.inbox?.length ?? 0,
    alerts: context?.alerts.length ?? 0,
    deadlines: context?.deadlines.length ?? 0,
    notices: context?.noticeCount ?? context?.notices?.length ?? 0,
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Farm journal</CardTitle>
        <CardDescription>
          Plain-language results, messages, and what needs attention.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-1">
          {(['turns', 'inbox', 'alerts', 'deadlines', 'notices'] as const).map(
            (entry) => (
              <button
                key={entry}
                type="button"
                onClick={() => setTab(entry)}
                className={`fb-focus rounded border px-2 py-1 text-xs capitalize ${
                  tab === entry
                    ? 'bg-foreground text-background'
                    : 'hover:bg-muted'
                }`}
              >
                {entry} ({counts[entry]})
              </button>
            ),
          )}
        </div>

        <select
          aria-label="Journal filter"
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          value={filter}
          onChange={(event) => setFilter(event.target.value as Filter)}
        >
          <option value="all">Everything</option>
          <option value="crops">Crops</option>
          <option value="animals">Animals</option>
          <option value="money">Money</option>
        </select>

        <section aria-live="polite" aria-label={`Journal ${tab}`}>
          {tab === 'turns' ? (
            <TurnsTab
              entries={entries}
              records={context?.records ?? []}
              {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
              onOpenInbox={() => setTab('inbox')}
              lastResult={lastResult}
              devMode={devMode}
              {...(highlightId === undefined ? {} : { highlightId })}
            />
          ) : tab === 'inbox' ? (
            <InboxTab
              entries={inbox}
              devMode={devMode}
              records={context?.records ?? []}
              journal={journal}
              {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
              onOpenJournalRow={(entryId) => {
                setHighlightId(entryId);
                setTab('turns');
              }}
            />
          ) : tab === 'alerts' ? (
            <AlertsTab
              alerts={alerts}
              records={context?.records ?? []}
              {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
              {...(onOpenTool === undefined ? {} : { onOpenTool })}
            />
          ) : tab === 'deadlines' ? (
            <DeadlinesTab
              deadlines={deadlines}
              {...(onOpenTool === undefined ? {} : { onOpenTool })}
            />
          ) : (
            <NoticesTab
              notices={context?.notices ?? []}
              total={context?.noticeCount ?? context?.notices?.length ?? 0}
              {...(context?.noticesDropped === undefined
                ? {}
                : { dropped: context.noticesDropped })}
              {...(context?.actionableNotices === undefined
                ? {}
                : { actionable: context.actionableNotices })}
              {...(onOpenTool === undefined ? {} : { onOpenTool })}
            />
          )}
        </section>
      </CardContent>
    </Card>
  );
}

function JournalEntryContent({
  entry,
  records,
  onOpenRecord,
  devMode,
}: {
  entry: JournalEntry;
  records: readonly EntityRecordView[];
  onOpenRecord?: (kind: string, id: string) => void;
  devMode: boolean;
}) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="secondary">{entry.title}</Badge>
      </div>
      <p className="mt-1">{explainCode(entry.code)}</p>
      <ul className="mt-0.5 space-y-0.5">
        {entry.lines.map((line, index) => (
          <li key={index}>{line}</li>
        ))}
      </ul>
      {onOpenRecord === undefined ? null : (
        <div className="mt-1 flex flex-wrap gap-1">
          {linkedRecordsFromCalls(entry.calls, records).map((link) => (
            <button
              key={`${link.kind}:${link.id}`}
              type="button"
              onClick={() => onOpenRecord(link.kind, link.id)}
              className="rounded-full border px-1.5 py-0.5 text-[10px] hover:bg-muted"
            >
              {link.kind}: {link.id}
            </button>
          ))}
        </div>
      )}
      {devMode && entry.calls !== undefined ? (
        <details className="mt-1">
          <summary className="cursor-pointer text-muted-foreground">
            Developer: calls
          </summary>
          <pre className="mt-1 max-h-32 overflow-auto text-[11px]">
            {entry.calls}
          </pre>
        </details>
      ) : null}
    </>
  );
}

type TurnRow =
  | { readonly kind: 'header'; readonly key: string; readonly label: string }
  | {
      readonly kind: 'entry';
      readonly key: string;
      readonly entry: JournalEntry;
    };

type TurnRowProps = {
  rows: readonly TurnRow[];
  records: readonly EntityRecordView[];
  onOpenRecord?: (kind: string, id: string) => void;
  devMode: boolean;
  highlightId?: string;
};

function TurnListRow({
  index,
  rows,
  records,
  onOpenRecord,
  devMode,
  highlightId,
  style,
  ariaAttributes,
}: RowComponentProps<TurnRowProps>) {
  const row = rows[index];
  if (row === undefined) return null;
  if (row.kind === 'header') {
    return (
      <div {...ariaAttributes} style={style} className="pt-1">
        <h4 className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
          {row.label}
        </h4>
      </div>
    );
  }
  return (
    <div {...ariaAttributes} style={style} className="pb-1">
      <div
        className={`rounded border p-2 text-xs ${
          highlightId === row.entry.id ? 'ring-1 ring-foreground' : ''
        }`}
      >
        <JournalEntryContent
          entry={row.entry}
          records={records}
          devMode={devMode}
          {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
        />
      </div>
    </div>
  );
}

function turnKey(index: number, data: TurnRowProps): string {
  return data.rows[index]?.key ?? String(index);
}

function TurnsTab({
  entries,
  lastResult,
  devMode,
  records,
  onOpenRecord,
  onOpenInbox,
  highlightId,
}: {
  entries: readonly JournalEntry[];
  lastResult: TurnResultView | undefined;
  devMode: boolean;
  records: readonly EntityRecordView[];
  onOpenRecord?: (kind: string, id: string) => void;
  onOpenInbox?: () => void;
  highlightId?: string;
}) {
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: TURN_ROW_HEIGHT,
  });
  const virtual = entries.length > VIRTUALIZE_AT;
  const groups = new Map<string, JournalEntry[]>();
  for (const entry of virtual ? entries : entries.slice(0, 10)) {
    const key = `Day ${entry.day} · ${entry.phase}`;
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }
  const rows: TurnRow[] = [];
  if (virtual) {
    for (const [key, list] of groups) {
      rows.push({ kind: 'header', key: `header:${key}`, label: key });
      for (const entry of list) {
        rows.push({ kind: 'entry', key: entry.id, entry });
      }
    }
  }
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
    <div className="space-y-2">
      {lastResult === undefined ? null : (
        <div className="fb-stamp">
          <Receipt
            title={explainCode(lastResult.code)}
            subtitle={`${lastResult.roundsLeft} actions left`}
            rows={lastResult.results.map((result, index) => ({
              label: result.name ?? `action ${index + 1}`,
              value: [
                explainCode(result.code),
                result.message,
                result.dedupeOutcome === 'cached'
                  ? 'replayed from cache'
                  : result.dedupeOutcome === 'conflict'
                    ? 'call id conflict'
                    : undefined,
                result.rolledBack === true
                  ? `rolled back${
                      result.failedIndex === undefined
                        ? ''
                        : ` (call ${result.failedIndex + 1} failed)`
                    }`
                  : undefined,
                result.ignoredArgs === undefined ||
                result.ignoredArgs.length === 0
                  ? undefined
                  : `ignored: ${result.ignoredArgs.join(', ')}`,
              ]
                .filter(isDefined)
                .join(' · '),
              kind: result.ok ? 'credit' : 'debit',
            }))}
            footer={
              <span className="flex flex-wrap items-center gap-2">
                {lastResult.ok ? (
                  <span className="text-success">Batch accepted</span>
                ) : (
                  <span className="text-destructive">Batch had problems</span>
                )}
                {lastResult.results.some(
                  (result) => result.rolledBack === true,
                ) ? (
                  <span className="text-warning">
                    Rolled back to the pre-batch state
                  </span>
                ) : null}
                {onOpenInbox === undefined ? null : (
                  <button
                    type="button"
                    onClick={onOpenInbox}
                    className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted"
                  >
                    View in inbox
                  </button>
                )}
              </span>
            }
          />
        </div>
      )}
      {lastResult === undefined
        ? null
        : lastResult.results.map((result, index) =>
            result.details === undefined ? null : (
              <details
                key={`${result.name ?? 'action'}-${index}`}
                className="rounded border p-2 text-xs"
              >
                <summary className="cursor-pointer text-muted-foreground">
                  {result.name ?? `action ${index + 1}`} details
                </summary>
                <dl className="mt-1 grid grid-cols-2 gap-x-3">
                  {Object.entries(result.details).map(([key, value]) => (
                    <div key={key} className="contents">
                      <dt className="text-muted-foreground">{key}</dt>
                      <dd className="text-right tabular-nums">
                        {typeof value === 'number' && /cents/i.test(key)
                          ? money(value)
                          : String(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
            ),
          )}
      {entries.length === 0 ? (
        <p className="text-xs text-muted-foreground">No turns yet.</p>
      ) : virtual ? (
        <List
          className="max-h-96 rounded border"
          rowCount={rows.length}
          rowHeight={rowHeight}
          rowComponent={TurnListRow}
          rowProps={{
            rows,
            records,
            devMode,
            ...(onOpenRecord === undefined ? {} : { onOpenRecord }),
            ...(highlightId === undefined ? {} : { highlightId }),
          }}
          rowKey={turnKey}
          defaultHeight={320}
          overscanCount={4}
          listRef={listRef}
          onFocus={keepFocusedRowVisible}
        />
      ) : (
        [...groups.entries()].map(([key, list]) => (
          <div key={key} className="space-y-1">
            <h4 className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {key}
            </h4>
            <ul className="space-y-1">
              {list.map((entry) => (
                <li
                  key={entry.id}
                  className={`rounded border p-2 text-xs ${
                    highlightId === entry.id ? 'ring-1 ring-foreground' : ''
                  }`}
                >
                  <JournalEntryContent
                    entry={entry}
                    records={records}
                    devMode={devMode}
                    {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
      {virtual ? (
        <p className="text-[10px] text-muted-foreground">
          {entries.length} turns.
        </p>
      ) : entries.length > 10 ? (
        <p className="text-[10px] text-muted-foreground">
          Showing 10 of {entries.length} turns.
        </p>
      ) : null}
    </div>
  );
}

function standingBand(
  value: string | number | boolean | undefined,
): string | undefined {
  return value === 'good' || value === 'watch' || value === 'poor'
    ? value
    : undefined;
}

export function StandingChip({ entry }: { entry: InboxEntryView }) {
  const details = entry.details ?? {};
  const band =
    standingBand(details['standing']) ?? standingBand(details['standingBand']);
  const weight = details['appliedWeighting'];
  if (band === undefined && weight === undefined) return null;
  return (
    <Badge variant={band === 'poor' ? 'destructive' : 'outline'}>
      {band === undefined ? '' : `standing ${band}`}
      {band !== undefined && weight !== undefined ? ' · ' : ''}
      {weight === undefined ? '' : `weight ×${weight}`}
    </Badge>
  );
}

type InboxItem = {
  readonly entry: InboxEntryView;
  readonly journalRow: JournalEntry | undefined;
  readonly links: readonly EntityLink[];
};

function InboxEntryContent({
  item,
  devMode,
  onOpenRecord,
  onOpenJournalRow,
}: {
  item: InboxItem;
  devMode: boolean;
  onOpenRecord?: (kind: string, id: string) => void;
  onOpenJournalRow?: (entryId: string) => void;
}) {
  const { entry, journalRow, links } = item;
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="secondary">{entry.tool}</Badge>
        {entry.ok === undefined ? null : (
          <Badge variant={entry.ok ? 'outline' : 'destructive'}>
            {entry.ok ? 'done' : 'refused'}
          </Badge>
        )}
        <StandingChip entry={entry} />
        <span className="text-muted-foreground">{explainCode(entry.code)}</span>
        {entry.navCents === undefined ? null : (
          <span className="ml-auto tabular-nums">
            NAV {money(entry.navCents)}
          </span>
        )}
      </div>
      <p className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap">
        {entry.text}
      </p>
      {entry.stateHash === undefined && links.length === 0 ? null : (
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {entry.stateHash === undefined ? null : (
            <span
              className="rounded border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
              title={entry.stateHash}
            >
              state {shortHash(entry.stateHash)}
            </span>
          )}
          {journalRow === undefined || onOpenJournalRow === undefined ? null : (
            <button
              type="button"
              onClick={() => onOpenJournalRow(journalRow.id)}
              className="rounded-full border px-1.5 py-0.5 text-[10px] hover:bg-muted"
            >
              Journal · Day {journalRow.day}
            </button>
          )}
          {onOpenRecord === undefined
            ? null
            : links.map((link) => (
                <button
                  key={`${link.kind}:${link.id}`}
                  type="button"
                  onClick={() => onOpenRecord(link.kind, link.id)}
                  className="rounded-full border px-1.5 py-0.5 text-[10px] hover:bg-muted"
                >
                  {link.kind}: {link.id}
                </button>
              ))}
        </div>
      )}
      {devMode && entry.raw !== undefined ? (
        <details className="mt-1">
          <summary className="cursor-pointer text-muted-foreground">
            Developer: raw
          </summary>
          <pre className="mt-1 max-h-32 overflow-auto text-[11px]">
            {entry.raw}
          </pre>
        </details>
      ) : null}
    </>
  );
}

type InboxRowProps = {
  items: readonly InboxItem[];
  devMode: boolean;
  onOpenRecord?: (kind: string, id: string) => void;
  onOpenJournalRow?: (entryId: string) => void;
};

function InboxListRow({
  index,
  items,
  devMode,
  onOpenRecord,
  onOpenJournalRow,
  style,
  ariaAttributes,
}: RowComponentProps<InboxRowProps>) {
  const item = items[index];
  if (item === undefined) return null;
  return (
    <li
      {...ariaAttributes}
      style={style}
      className="rounded border p-2 text-xs"
    >
      <InboxEntryContent
        item={item}
        devMode={devMode}
        {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
        {...(onOpenJournalRow === undefined ? {} : { onOpenJournalRow })}
      />
    </li>
  );
}

function inboxKey(index: number, data: InboxRowProps): string {
  return data.items[index]?.entry.id ?? String(index);
}

export function InboxTab({
  entries,
  devMode,
  records,
  journal,
  onOpenRecord,
  onOpenJournalRow,
}: {
  entries: readonly InboxEntryView[];
  devMode: boolean;
  records: readonly EntityRecordView[];
  journal: readonly JournalEntry[];
  onOpenRecord?: (kind: string, id: string) => void;
  onOpenJournalRow?: (entryId: string) => void;
}) {
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: INBOX_ROW_HEIGHT,
  });
  if (entries.length === 0) {
    return <p className="text-xs text-muted-foreground">Nothing yet.</p>;
  }
  const virtual = entries.length > VIRTUALIZE_AT;
  const shown = virtual ? entries : entries.slice(0, 10);
  // The journal row for an inbox entry shares the envelope's state hash; an
  // older entry without a hash simply has no row to link.
  const journalRowFor = (entry: InboxEntryView): JournalEntry | undefined =>
    entry.stateHash === undefined
      ? undefined
      : journal.find((row) =>
          row.witness?.some((witness) => witness.stateHash === entry.stateHash),
        );
  const items: InboxItem[] = shown.map((entry) => ({
    entry,
    journalRow: journalRowFor(entry),
    links:
      entry.entityRefs ??
      linkedRecordsFromText(
        `${entry.text} ${entry.raw ?? ''} ${JSON.stringify(entry.details ?? {})}`,
        records,
      ),
  }));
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
    <>
      {virtual ? (
        <List
          tagName="ul"
          className="max-h-96"
          rowCount={items.length}
          rowHeight={rowHeight}
          rowComponent={InboxListRow}
          rowProps={{
            items,
            devMode,
            ...(onOpenRecord === undefined ? {} : { onOpenRecord }),
            ...(onOpenJournalRow === undefined ? {} : { onOpenJournalRow }),
          }}
          rowKey={inboxKey}
          defaultHeight={320}
          overscanCount={4}
          listRef={listRef}
          onFocus={keepFocusedRowVisible}
        />
      ) : (
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.entry.id} className="rounded border p-2 text-xs">
              <InboxEntryContent
                item={item}
                devMode={devMode}
                {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
                {...(onOpenJournalRow === undefined
                  ? {}
                  : { onOpenJournalRow })}
              />
            </li>
          ))}
        </ul>
      )}
      {entries.length > shown.length ? (
        <p className="mt-1 text-[10px] text-muted-foreground">
          Showing {shown.length} of {entries.length} inbox entries.
        </p>
      ) : virtual ? (
        <p className="mt-1 text-[10px] text-muted-foreground">
          {entries.length} inbox entries.
        </p>
      ) : null}
    </>
  );
}

const ALERT_LIMIT = 10;

function AlertsTab({
  alerts,
  records,
  onOpenRecord,
  onOpenTool,
}: {
  alerts: readonly unknown[];
  records: readonly EntityRecordView[];
  onOpenRecord?: (kind: string, id: string) => void;
  onOpenTool?: (tool: string) => void;
}) {
  if (alerts.length === 0) {
    return <p className="text-xs text-muted-foreground">No alerts.</p>;
  }
  // Critical work first, one row per event; the total below stays the
  // engine's count, not the de-duplicated length.
  const ordered = orderAlerts(alerts);
  const shown = ordered.slice(0, ALERT_LIMIT);
  return (
    <>
      <ul className="space-y-1 text-xs">
        {shown.map((alert, index) => {
          const record = asRecord(alert);
          const severity = record['severity'];
          const enablingTool = record['enablingTool'];
          const basis = record['basis'];
          const id = record['id'];
          const kind = record['kind'];
          return (
            <li key={`${String(record['id'] ?? summaryOf(alert))}-${index}`}>
              <AlertRow
                {...(typeof id === 'string' ? { id } : {})}
                {...(typeof kind === 'string' ? { kind } : {})}
                message={summaryOf(alert)}
                {...(typeof severity === 'string' ? { severity } : {})}
                {...(typeof enablingTool === 'string' ? { enablingTool } : {})}
                {...(typeof basis === 'string' ? { basis } : {})}
                links={linkedRecordsFromText(
                  `${summaryOf(alert)} ${JSON.stringify(record)}`,
                  records,
                )}
                {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
                {...(onOpenTool === undefined ? {} : { onOpenTool })}
              />
            </li>
          );
        })}
      </ul>
      {alerts.length > ALERT_LIMIT ? (
        <p className="mt-1 text-[10px] text-muted-foreground">
          Showing {ALERT_LIMIT} of {alerts.length} alerts.
        </p>
      ) : null}
    </>
  );
}

const DEADLINE_LIMIT = 10;

function DeadlinesTab({
  deadlines,
  onOpenTool,
}: {
  deadlines: readonly unknown[];
  onOpenTool?: (tool: string) => void;
}) {
  if (deadlines.length === 0) {
    return <p className="text-xs text-muted-foreground">No deadlines.</p>;
  }
  // Urgency order from the engine's own days-remaining value; an undated
  // deadline sorts last rather than pretending to be due today.
  const ordered = [...deadlines].sort((left, right) => {
    const leftDays = asRecord(left)['daysUntil'];
    const rightDays = asRecord(right)['daysUntil'];
    return (
      (typeof leftDays === 'number' ? leftDays : Number.MAX_SAFE_INTEGER) -
      (typeof rightDays === 'number' ? rightDays : Number.MAX_SAFE_INTEGER)
    );
  });
  return (
    <>
      <ul className="space-y-1 text-xs">
        {ordered.slice(0, DEADLINE_LIMIT).map((deadline, index) => {
          const record = asRecord(deadline);
          const kind = record['kind'];
          const days = record['daysUntil'];
          const amount = record['amountCents'];
          const severity = record['severity'];
          const enablingTool = record['enablingTool'];
          const affected = Array.isArray(record['affectedIds'])
            ? record['affectedIds'].length
            : 0;
          return (
            <li
              key={`${String(kind)}-${index}`}
              className="rounded border px-2 py-1"
            >
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span>{titleCase(String(kind ?? 'deadline'))}</span>
                {typeof days === 'number' ? (
                  <span
                    className={`tabular-nums ${
                      days <= 7 ? 'font-semibold text-warning' : ''
                    }`}
                  >
                    {days < 0 ? `${-days}d late` : `in ${days}d`}
                  </span>
                ) : (
                  <span className="text-muted-foreground">
                    date not published
                  </span>
                )}
                {typeof amount === 'number' ? (
                  <span className="tabular-nums">{money(amount)}</span>
                ) : null}
                {typeof severity !== 'string' ? null : (
                  <Badge
                    variant={
                      severity === 'critical' || severity === 'high'
                        ? 'destructive'
                        : 'outline'
                    }
                  >
                    {severity}
                  </Badge>
                )}
                {affected === 0 ? null : (
                  <span className="text-[10px] text-muted-foreground">
                    {affected} affected
                  </span>
                )}
                {typeof enablingTool !== 'string' ? null : onOpenTool ===
                  undefined ? (
                  <span className="rounded border px-1.5 py-0.5 font-mono text-[10px]">
                    {enablingTool}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenTool(enablingTool)}
                    className="rounded border px-1.5 py-0.5 font-mono text-[10px] hover:bg-muted"
                  >
                    Open {enablingTool}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ul>
      {deadlines.length > DEADLINE_LIMIT ? (
        <p className="mt-1 text-[10px] text-muted-foreground">
          Showing {DEADLINE_LIMIT} of {deadlines.length} deadlines.
        </p>
      ) : null}
    </>
  );
}

const NOTICE_LIMIT = 10;

/**
 * Engine notices with the truthful total beside the visible slice. The total
 * comes from the engine, never from the rows on screen, and no severity is
 * implied because the engine publishes none.
 */
export function NoticesTab({
  notices,
  total,
  dropped,
  actionable,
  onOpenTool,
}: {
  notices: readonly {
    readonly id: string;
    readonly message: string;
    readonly day: number;
    readonly phase: string;
    readonly enablingTool?: string;
  }[];
  total: number;
  dropped?: number;
  actionable?: number;
  onOpenTool?: (tool: string) => void;
}) {
  const shown = notices.slice(0, NOTICE_LIMIT);
  return (
    <div className="space-y-1 text-xs">
      <p className="flex flex-wrap items-baseline gap-1">
        <span className="font-semibold tabular-nums">{total}</span>
        <span>notices</span>
        <span className="text-muted-foreground">
          - showing {shown.length} of {notices.length}, sorted by id
          {dropped === undefined || dropped === 0
            ? ''
            : `; ${dropped} dropped by the engine cap`}
          {actionable === undefined || actionable === 0
            ? ''
            : `; ${actionable} carry an action`}
        </span>
      </p>
      {notices.length === 0 ? (
        <p className="text-muted-foreground">
          No notices yet. Events appear here as the farm runs.
        </p>
      ) : (
        <ul className="space-y-1">
          {shown.map((notice) => (
            <li key={notice.id} className="rounded border px-2 py-1">
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="select-text font-mono text-[10px] text-muted-foreground">
                  {notice.id}
                </span>
                <span className="min-w-0 flex-1">{notice.message}</span>
                <span className="text-[10px] text-muted-foreground">
                  day {notice.day} · {notice.phase}
                </span>
                {notice.enablingTool === undefined ? null : onOpenTool ===
                  undefined ? (
                  <span className="rounded border px-1.5 py-0.5 font-mono text-[10px]">
                    {notice.enablingTool}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenTool(notice.enablingTool ?? '')}
                    className="rounded border px-1.5 py-0.5 font-mono text-[10px] hover:bg-muted"
                  >
                    {notice.enablingTool}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {notices.length > NOTICE_LIMIT ? (
        <p className="text-[10px] text-muted-foreground">
          Showing {NOTICE_LIMIT} of {notices.length} kept notices; the engine
          holds {total} in total.
        </p>
      ) : null}
    </div>
  );
}
