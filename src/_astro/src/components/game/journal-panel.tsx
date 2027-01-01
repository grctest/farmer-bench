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
import { AlertRow, CopyButton, Receipt } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { orderAlerts } from '@/game/alert-order';
import { toolCapabilityLabel } from '@/game/entity-label';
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
import { toolLabel } from '@/game/tool-labels';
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
  onOpenTool?: (tool: string, targetId?: string) => void;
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
  const notices = (context?.notices ?? []).filter((notice) =>
    matches(toolCategory(notice.message)),
  );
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
                className={`fb-focus rounded border px-2 py-1 text-xs capitalize tabular-nums ${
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
              notices={notices}
              total={context?.noticeCount ?? context?.notices?.length ?? 0}
              {...(context === undefined ? { loading: true } : {})}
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
  const [showAll, setShowAll] = useState(false);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: TURN_ROW_HEIGHT,
  });
  const virtual = entries.length > VIRTUALIZE_AT;
  const groups = new Map<string, JournalEntry[]>();
  for (const entry of virtual || showAll ? entries : entries.slice(0, 10)) {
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
              label: toolLabel(result.name ?? `action ${index + 1}`),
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
                  {toolLabel(result.name ?? `action ${index + 1}`)} details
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
        <div className="flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
          <span>
            Showing {showAll ? entries.length : 10} of {entries.length} turns.
          </span>
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="rounded border px-1.5 py-0.5 hover:bg-muted"
          >
            {showAll ? 'Show first 10' : `Show all ${entries.length}`}
          </button>
        </div>
      ) : null}
    </div>
  );
}

function standingBand(
  value: string | number | boolean | undefined,
): string | undefined {
  return value === 'good' ||
    value === 'watch' ||
    value === 'poor' ||
    value === 'trusted' ||
    value === 'neutral' ||
    value === 'blacklisted'
    ? value
    : undefined;
}

export function StandingChip({ entry }: { entry: InboxEntryView }) {
  const details = entry.details ?? {};
  const band =
    standingBand(details['advisorStanding']) ??
    standingBand(details['creditStanding']) ??
    standingBand(details['counterpartyStanding']) ??
    standingBand(details['standing']) ??
    standingBand(details['standingBand']);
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
  const [fullText, setFullText] = useState(false);
  const textIsLong = entry.text.length > 280;
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="secondary">{toolCapabilityLabel(entry.tool)}</Badge>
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
      <p
        className={`mt-1 overflow-auto whitespace-pre-wrap ${
          fullText ? '' : 'max-h-32'
        }`}
      >
        {entry.text}
      </p>
      {textIsLong ? (
        <button
          type="button"
          onClick={() => setFullText(!fullText)}
          className="mt-0.5 rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted"
        >
          {fullText
            ? 'Show less'
            : `Show full text (${entry.text.length} characters)`}
        </button>
      ) : null}
      {entry.stateHash === undefined && links.length === 0 ? null : (
        <div className="mt-1 flex flex-wrap items-center gap-1">
          {entry.stateHash === undefined ? null : (
            <>
              <span
                className="rounded border px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground"
                title={entry.stateHash}
              >
                state {shortHash(entry.stateHash)}
              </span>
              <CopyButton
                value={entry.stateHash}
                label="Copy"
                ariaLabel="Copy state hash"
                className="rounded border px-1.5 py-0.5 text-[10px] text-muted-foreground hover:bg-muted"
              />
            </>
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
  const [showAll, setShowAll] = useState(false);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: INBOX_ROW_HEIGHT,
  });
  if (entries.length === 0) {
    return <p className="text-xs text-muted-foreground">Nothing yet.</p>;
  }
  const virtual = entries.length > VIRTUALIZE_AT;
  const shown = virtual || showAll ? entries : entries.slice(0, 10);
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
        <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
          <span>
            Showing {shown.length} of {entries.length} inbox entries.
          </span>
          {virtual ? null : (
            <button
              type="button"
              onClick={() => setShowAll(!showAll)}
              className="rounded border px-1.5 py-0.5 hover:bg-muted"
            >
              {showAll ? 'Show first 10' : `Show all ${entries.length}`}
            </button>
          )}
        </div>
      ) : virtual ? (
        <p className="mt-1 text-[10px] text-muted-foreground">
          {entries.length} inbox entries.
        </p>
      ) : null}
    </>
  );
}

const ALERT_LIMIT = 10;

/** Zone or field identity carried by a zone briefing alert, when published. */
function alertZone(alert: unknown): string | undefined {
  const record = asRecord(alert);
  const data = asRecord(record['data']);
  for (const value of [
    data['zoneId'],
    data['fieldId'],
    record['zoneId'],
    record['fieldId'],
  ]) {
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

/** The engine's structured cause chain, when the alert carries one. */
function alertCauseChain(alert: unknown): readonly string[] {
  const chain = asRecord(alert)['causeChain'];
  return Array.isArray(chain)
    ? chain.filter(
        (step): step is string => typeof step === 'string' && step.length > 0,
      )
    : [];
}

export function AlertsTab({
  alerts,
  records,
  onOpenRecord,
  onOpenTool,
}: {
  alerts: readonly unknown[];
  records: readonly EntityRecordView[];
  onOpenRecord?: (kind: string, id: string) => void;
  onOpenTool?: (tool: string, targetId?: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const [zoneFilter, setZoneFilter] = useState('all');
  if (alerts.length === 0) {
    return <p className="text-xs text-muted-foreground">No alerts.</p>;
  }
  // Critical work first, one row per event; the total below stays the
  // engine's count, not the de-duplicated length.
  const ordered = orderAlerts(alerts);
  const zones = [...new Set(alerts.map(alertZone).filter(isDefined))].sort();
  const matching =
    zoneFilter === 'all'
      ? ordered
      : ordered.filter((alert) => alertZone(alert) === zoneFilter);
  const shown = showAll ? matching : matching.slice(0, ALERT_LIMIT);
  const folded = alerts.length - ordered.length;
  const severityCounts = new Map<string, number>();
  for (const alert of alerts) {
    const severity = asRecord(alert)['severity'];
    if (typeof severity !== 'string') continue;
    severityCounts.set(severity, (severityCounts.get(severity) ?? 0) + 1);
  }
  const severitySummary = [...severityCounts.entries()]
    .map(([severity, count]) => `${count} ${severity}`)
    .join(' · ');
  return (
    <>
      <p className="text-[10px] text-muted-foreground">
        Source: engine alert feed · {alerts.length} alerts, ranked critical
        first
        {folded === 0 ? '' : `; ${folded} duplicate rows folded`}
        {zones.length === 0 ? '' : `; ${zones.length} zones`}
        {severitySummary === '' ? '' : ` · ${severitySummary}`}
      </p>
      {zones.length < 2 ? null : (
        <label className="flex items-center gap-1 text-[10px]">
          Zone
          <select
            aria-label="Alert zone"
            className="rounded border bg-background px-1 py-0.5"
            value={zoneFilter}
            onChange={(event) => setZoneFilter(event.target.value)}
          >
            <option value="all">All zones</option>
            {zones.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </label>
      )}
      <ul className="space-y-1 text-xs">
        {shown.map((alert, index) => {
          const record = asRecord(alert);
          const severity = record['severity'];
          const enablingTool = record['enablingTool'];
          const basis = record['basis'];
          const id = record['id'];
          const kind = record['kind'];
          const chain = alertCauseChain(alert);
          const zone = alertZone(alert);
          const requires = record['requires'];
          const remedy =
            typeof requires === 'string' && requires.length > 0
              ? requires
              : undefined;
          const alertTool =
            typeof enablingTool === 'string' ? enablingTool : undefined;
          return (
            <li key={`${String(record['id'] ?? summaryOf(alert))}-${index}`}>
              <AlertRow
                {...(typeof id === 'string' ? { id } : {})}
                {...(typeof kind === 'string' ? { kind } : {})}
                message={summaryOf(alert)}
                {...(typeof severity === 'string' ? { severity } : {})}
                {...(alertTool === undefined
                  ? {}
                  : { enablingTool: toolLabel(alertTool) })}
                {...(typeof basis === 'string' ? { basis } : {})}
                links={linkedRecordsFromText(
                  `${summaryOf(alert)} ${JSON.stringify(record)}`,
                  records,
                )}
                {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
                {...(alertTool === undefined || onOpenTool === undefined
                  ? {}
                  : {
                      onOpenTool: () => onOpenTool?.(alertTool ?? '', zone),
                    })}
              />
              {zone === undefined &&
              chain.length === 0 &&
              remedy === undefined ? null : (
                <div className="mt-0.5 flex flex-wrap items-baseline gap-1 pl-2 text-[10px] text-muted-foreground">
                  {zone === undefined ? null : (
                    <span className="rounded border px-1 py-0.5">
                      zone {zone}
                    </span>
                  )}
                  {chain.length === 0 ? null : (
                    <span>cause: {chain.join(' ← ')}</span>
                  )}
                  {remedy === undefined ? null : (
                    <span>requires: {remedy}</span>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
        {matching.length > ALERT_LIMIT ? (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="rounded border px-1.5 py-0.5 hover:bg-muted"
          >
            {showAll
              ? `Show first ${ALERT_LIMIT}`
              : `Show all ${matching.length}`}
          </button>
        ) : null}
        <span>
          Showing {shown.length} of {matching.length}
          {zoneFilter === 'all' ? '' : ` in zone ${zoneFilter}`}.
        </span>
      </div>
      <details className="text-[10px] text-muted-foreground">
        <summary className="cursor-pointer">
          Compare engine order with ranked order
        </summary>
        <p>Engine order: {alerts.map(alertTitle).join(' · ')}</p>
        <p>Ranked order: {ordered.map(alertTitle).join(' · ')}</p>
      </details>
    </>
  );
}

function alertTitle(alert: unknown): string {
  const record = asRecord(alert);
  const id = record['id'];
  return typeof id === 'string' ? id : summaryOf(alert);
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
                  <span className="rounded border px-1.5 py-0.5 text-[10px]">
                    {toolLabel(enablingTool)}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenTool(enablingTool)}
                    className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted"
                  >
                    Open {toolLabel(enablingTool)}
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
  loading,
  dropped,
  actionable,
  onOpenTool,
}: {
  notices: readonly {
    readonly id: string;
    readonly code?: string;
    readonly message: string;
    readonly day: number;
    readonly phase: string;
    readonly yearIndex?: number;
    readonly enablingTool?: string;
  }[];
  total: number;
  loading?: boolean;
  dropped?: number;
  actionable?: number;
  onOpenTool?: (tool: string) => void;
}) {
  const [year, setYear] = useState('all');
  const [actionOnly, setActionOnly] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const years = [
    ...new Set(
      notices
        .map((notice) => notice.yearIndex)
        .filter((index): index is number => typeof index === 'number'),
    ),
  ].sort((left, right) => left - right);
  const matching = notices.filter(
    (notice) =>
      (year === 'all' || String(notice.yearIndex) === year) &&
      (!actionOnly || notice.enablingTool !== undefined),
  );
  // The engine keeps the latest notices but the observation sorts them
  // ascending by id, so the newest kept entries are at the end of the slice.
  const shown = showAll ? matching : matching.slice(-NOTICE_LIMIT);
  return (
    <div className="space-y-1 text-xs">
      <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <span className="font-semibold tabular-nums">{total}</span>
        <span>notices</span>
        <span className="tabular-nums text-muted-foreground">
          showing the newest {shown.length} of {matching.length} matching
          {matching.length === notices.length
            ? ', by id'
            : ` (${notices.length} kept), by id`}
        </span>
        {dropped === undefined || dropped === 0 ? null : (
          <Badge variant="destructive" className="tabular-nums">
            {dropped} dropped by the engine cap
          </Badge>
        )}
        {actionable === undefined || actionable === 0 ? null : (
          <Badge variant="outline" className="tabular-nums">
            {actionable} carry an action
          </Badge>
        )}
      </p>
      <div className="flex flex-wrap items-center gap-2 text-[10px]">
        {years.length < 2 ? null : (
          <label className="flex items-center gap-1">
            Year
            <select
              aria-label="Notice year"
              className="rounded border bg-background px-1 py-0.5"
              value={year}
              onChange={(event) => setYear(event.target.value)}
            >
              <option value="all">All years</option>
              {years.map((index) => (
                <option key={index} value={String(index)}>
                  Year {index + 1}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="flex items-center gap-1">
          <input
            type="checkbox"
            checked={actionOnly}
            onChange={(event) => setActionOnly(event.target.checked)}
          />
          Actionable only
        </label>
        {matching.length > NOTICE_LIMIT ? (
          <button
            type="button"
            onClick={() => setShowAll(!showAll)}
            className="rounded border px-1.5 py-0.5 hover:bg-muted"
          >
            {showAll ? `Newest ${NOTICE_LIMIT}` : `Show all ${matching.length}`}
          </button>
        ) : null}
      </div>
      {notices.length === 0 ? (
        <p className="text-muted-foreground">
          {loading === true
            ? 'Loading notices...'
            : 'No notices yet. Events appear here as the farm runs.'}
        </p>
      ) : matching.length === 0 ? (
        <p className="text-muted-foreground">
          No notices match this year or filter.
        </p>
      ) : (
        <ul className="space-y-1">
          {shown.map((notice) => (
            <li key={notice.id} className="rounded border px-2 py-1">
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="select-text font-mono text-[10px] text-muted-foreground">
                  {notice.id}
                </span>
                <CopyButton value={notice.id} label="Copy id" />
                <span className="min-w-0 flex-1" title={notice.message}>
                  {notice.message}
                </span>
                {notice.code === undefined ? null : (
                  <span
                    className="rounded border px-1 py-0.5 text-[10px] text-muted-foreground"
                    title={notice.code}
                  >
                    {explainCode(notice.code)}
                  </span>
                )}
                <span className="tabular-nums text-[10px] text-muted-foreground">
                  {notice.yearIndex === undefined
                    ? ''
                    : `year ${notice.yearIndex + 1} · `}
                  day {notice.day} · {notice.phase}
                </span>
                {notice.enablingTool === undefined ? null : onOpenTool ===
                  undefined ? (
                  <span className="rounded border px-1.5 py-0.5 text-[10px]">
                    {toolLabel(notice.enablingTool ?? '')}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenTool(notice.enablingTool ?? '')}
                    className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted"
                  >
                    {toolLabel(notice.enablingTool ?? '')}
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
      {matching.length > shown.length ? (
        <p className="text-[10px] text-muted-foreground">
          Showing the newest {shown.length} of {matching.length} matching
          notices; the engine holds {total} in total.
        </p>
      ) : null}
    </div>
  );
}
