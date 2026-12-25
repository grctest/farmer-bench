import { type FocusEvent, type ReactNode, useState } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import { match } from 'ts-pattern';
import { api } from '@/api/client';
import type {
  PromptBudgetTurnView,
  PromptBudgetView,
  RunIntegrityView,
  SessionDetail,
  TimelineView,
  TranscriptView,
  TurnContext,
} from '@/api/types.ts';
import { ErrorState } from '@/components/common/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { complaintBreakPlan, complaintChainHops } from '@/game/chain-plan';
import { toolCapabilityLabel } from '@/game/entity-label';
import { type Resource, useResource } from '@/hooks/use-resource';
import { money, shortTime } from '@/lib/format';
import type { DeskProps } from './desk-types.ts';

// @lat: [[web-client#Web client#Components#History desk]]
type HistoryTab =
  | 'transcript'
  | 'prompt-budget'
  | 'timeline'
  | 'chains'
  | 'inbox'
  | 'console'
  | 'rollback';

const TABS: readonly { id: HistoryTab; label: string }[] = [
  { id: 'transcript', label: 'Transcript' },
  { id: 'prompt-budget', label: 'Advisor view' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'chains', label: 'Failure chain' },
  { id: 'inbox', label: 'Inbox' },
  { id: 'console', label: 'Session console' },
  { id: 'rollback', label: 'Rollback' },
];

const PAGE_SIZE = 50;
const SNIPPET_LENGTH = 240;

function snippet(text: string): string {
  return text.length > SNIPPET_LENGTH
    ? `${text.slice(0, SNIPPET_LENGTH)}…`
    : text;
}

type VirtualRowData = {
  readonly renderRow: (index: number) => ReactNode;
  readonly rowClassName: string;
};

function VirtualRow({
  index,
  renderRow,
  rowClassName,
  style,
  ariaAttributes,
}: RowComponentProps<VirtualRowData>) {
  return (
    <li {...ariaAttributes} style={style} className={rowClassName}>
      {renderRow(index)}
    </li>
  );
}

/**
 * Long desk lists (transcripts, timelines, inboxes, budgets, chains,
 * snapshots) render through react-window so only the visible rows mount.
 * Heights are measured dynamically; `estimate` is the pre-measure height.
 */
function VirtualStack({
  count,
  estimate,
  resetKey,
  renderRow,
  keyOf,
  tagName = 'ul',
  rowClassName,
  maxHeight = 360,
}: {
  count: number;
  estimate: number;
  resetKey: string;
  renderRow: (index: number) => ReactNode;
  keyOf: (index: number) => string | number;
  tagName?: 'ul' | 'ol';
  rowClassName: string;
  maxHeight?: number;
}) {
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: estimate,
    key: resetKey,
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
  if (count === 0) return null;
  return (
    <List
      tagName={tagName}
      rowCount={count}
      rowHeight={rowHeight}
      rowComponent={VirtualRow}
      rowProps={{ renderRow, rowClassName }}
      rowKey={(index) => keyOf(index)}
      defaultHeight={maxHeight}
      style={{ maxHeight }}
      overscanCount={4}
      listRef={listRef}
      onFocus={keepFocusedRowVisible}
    />
  );
}

function StatChip({
  label,
  value,
}: {
  label: string;
  value: number | undefined;
}) {
  return (
    <Badge variant="outline" className="h-auto gap-1.5 px-2.5 py-1 font-normal">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium tabular-nums">{value ?? '…'}</span>
    </Badge>
  );
}

function TranscriptPanel({
  transcript,
  offset,
  onOffset,
  query,
  onQuery,
}: {
  transcript: Resource<TranscriptView>;
  offset: number;
  onOffset: (offset: number) => void;
  query: string;
  onQuery: (query: string) => void;
}) {
  const needle = query.trim().toLowerCase();
  const entries = (transcript.data?.entries ?? []).filter(
    (entry) =>
      needle === '' ||
      entry.toolCalls.some((tool) => tool.toLowerCase().includes(needle)),
  );
  const total = transcript.data?.total ?? 0;
  return (
    <Card size="sm">
      <CardContent className="space-y-3">
        <Input
          aria-label="Filter transcript by tool name"
          placeholder="Filter by tool name"
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
        <ErrorState error={transcript.error} />
        {transcript.loading ? (
          <p className="text-sm text-muted-foreground">Loading transcript…</p>
        ) : transcript.data === undefined ? null : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {needle === ''
              ? 'No transcript entries yet.'
              : 'No entries on this page match that tool name.'}
          </p>
        ) : (
          <VirtualStack
            count={entries.length}
            estimate={62}
            resetKey={`${offset}:${needle}`}
            rowClassName="border-b pb-2 text-sm"
            renderRow={(index) => {
              const entry = entries[index];
              if (entry === undefined) return null;
              return (
                <>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline">tick {entry.tick}</Badge>
                    <Badge variant="outline">{entry.phase}</Badge>
                    <Badge variant="outline">round {entry.round}</Badge>
                    {entry.errorCode === null ? null : (
                      <Badge variant="destructive">{entry.errorCode}</Badge>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    {entry.toolCalls.length === 0
                      ? '(no tool calls)'
                      : entry.toolCalls.join(', ')}
                  </p>
                </>
              );
            }}
            keyOf={(index) => entries[index]?.seq ?? index}
          />
        )}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            disabled={offset === 0}
            onClick={() => onOffset(Math.max(0, offset - PAGE_SIZE))}
          >
            Previous
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={
              transcript.data === undefined || offset + PAGE_SIZE >= total
            }
            onClick={() => onOffset(offset + PAGE_SIZE)}
          >
            Next
          </Button>
          <span className="text-xs tabular-nums text-muted-foreground">
            {total === 0
              ? 'No entries'
              : `${offset + 1}–${Math.min(offset + PAGE_SIZE, total)} of ${total}`}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}

function TimelinePanel({ timeline }: { timeline: Resource<TimelineView> }) {
  const entries = timeline.data?.entries ?? [];
  return (
    <Card size="sm">
      <CardContent className="space-y-3">
        <ErrorState error={timeline.error} />
        {timeline.loading ? (
          <p className="text-sm text-muted-foreground">Loading timeline…</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No timeline entries yet.
          </p>
        ) : (
          <VirtualStack
            tagName="ol"
            count={entries.length}
            estimate={48}
            resetKey={String(entries.length)}
            rowClassName="flex flex-wrap items-baseline gap-2 border-b pb-2 text-sm"
            renderRow={(index) => {
              const entry = entries[index];
              if (entry === undefined) return null;
              return (
                <>
                  <span className="w-20 shrink-0 font-mono text-xs text-muted-foreground">
                    tick {entry.tick}
                  </span>
                  <Badge
                    variant={entry.kind === 'event' ? 'secondary' : 'outline'}
                  >
                    {entry.kind === 'day_log' ? 'day log' : entry.kind}
                  </Badge>
                  {entry.day === undefined ? null : (
                    <span className="text-xs text-muted-foreground">
                      day {entry.day}
                      {entry.phase === undefined ? '' : ` · ${entry.phase}`}
                    </span>
                  )}
                  <span className="min-w-0 basis-full break-words">
                    {entry.summary}
                  </span>
                </>
              );
            }}
            keyOf={(index) => {
              const entry = entries[index];
              return entry === undefined ? index : `${entry.kind}-${entry.seq}`;
            }}
          />
        )}
        {(timeline.data?.diagnostics ?? []).map((diagnostic) => (
          <p key={diagnostic} className="text-xs text-muted-foreground">
            {diagnostic}
          </p>
        ))}
      </CardContent>
    </Card>
  );
}

function InboxPanel({ detail }: { detail: SessionDetail | undefined }) {
  const entries = detail?.inbox ?? [];
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        {detail === undefined ? (
          <p className="text-sm text-muted-foreground">Loading inbox…</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No inbox messages yet.
          </p>
        ) : (
          <VirtualStack
            count={entries.length}
            estimate={66}
            resetKey={String(entries.length)}
            rowClassName="border-b pb-2 text-sm"
            maxHeight={320}
            renderRow={(index) => {
              const entry = entries[index];
              if (entry === undefined) return null;
              return (
                <>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary">{entry.tool}</Badge>
                    <Badge variant="outline">{entry.code}</Badge>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {shortTime(entry.at)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {snippet(entry.text)}
                  </p>
                </>
              );
            }}
            keyOf={(index) => entries[index]?.id ?? index}
          />
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Session Console: bounded call log plus honest save state. Every value shown
 * comes from the `console` slice the session endpoint publishes; a missing
 * slice is named, never filled with a guessed call list.
 */
function SessionConsolePanel({ detail }: { detail: SessionDetail | undefined }) {
  const consoleView = detail?.console;
  if (detail === undefined) {
    return (
      <Card size="sm">
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Loading session console…
          </p>
        </CardContent>
      </Card>
    );
  }
  if (consoleView === undefined) {
    return (
      <Card size="sm">
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Session console not published to this view.
          </p>
        </CardContent>
      </Card>
    );
  }
  const { calls, callsDropped, persistence, guards } = consoleView;
  const entries = Object.entries;
  return (
    <Card size="sm">
      <CardContent className="space-y-2">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Badge variant={persistence.saved ? 'secondary' : 'outline'}>
            {persistence.saved ? 'Saved' : 'Not saved'}
          </Badge>
          {persistence.unsaved ? (
            <Badge variant="destructive">Unsaved changes</Badge>
          ) : null}
          <span className="text-muted-foreground">
            {persistence.state} · {persistence.snapshotCount} snapshot
            {persistence.snapshotCount === 1 ? '' : 's'}
          </span>
          {guards === undefined ? null : (
            <Badge
              variant={
                guards.locks.some((lock) => lock.locked)
                  ? 'destructive'
                  : 'outline'
              }
            >
              {guards.locks.length} guard lock
              {guards.locks.length === 1 ? '' : 's'}
              {guards.locks.some((lock) => lock.locked) ? ' · locked' : ''}
            </Badge>
          )}
        </div>
        {callsDropped > 0 ? (
          <p className="text-xs text-muted-foreground">
            {callsDropped} older call{callsDropped === 1 ? '' : 's'} dropped
            from this bounded log.
          </p>
        ) : null}
        {calls.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No calls recorded for this session yet.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {calls.map((call) => (
              <li
                key={call.index}
                className="flex flex-wrap items-baseline gap-x-2 rounded border px-2 py-1"
              >
                <span className="tabular-nums text-muted-foreground">
                  #{call.index}
                </span>
                <span className="font-medium">
                  {toolCapabilityLabel(call.tool)}
                </span>
                <Badge variant={call.ok ? 'secondary' : 'destructive'}>
                  {call.ok ? 'ok' : (call.code ?? 'failed')}
                </Badge>
                <span className="text-muted-foreground">{call.state}</span>
                <span className="ml-auto text-muted-foreground">
                  {shortTime(call.at)}
                </span>
                {entries(call.args ?? {}).map(([key, value]) => (
                  <span key={`a-${key}`} className="text-muted-foreground">
                    {key}: <span className="tabular-nums">{String(value)}</span>
                  </span>
                ))}
                {entries(call.result ?? {}).map(([key, value]) => (
                  <span key={`r-${key}`} className="text-muted-foreground">
                    {key}: <span className="tabular-nums">{String(value)}</span>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

/** Readable prompt size in thousands of characters. */
function formatChars(value: number): string {
  return value >= 1_000 ? `${(value / 1_000).toFixed(1)}k` : String(value);
}

/** Plain-language budget source from the recorded context source. */
function budgetSourceLabel(budget: PromptBudgetView): string {
  if (budget.source === 'explicit') return 'explicit budget';
  if (budget.source.startsWith('model-context:')) return 'model-derived';
  if (budget.source === 'default') return 'default window';
  if (budget.source.startsWith('fallback:')) {
    return `fallback window (${budget.source.slice('fallback:'.length)})`;
  }
  return budget.source;
}

function PromptBudgetRow({ turn }: { turn: PromptBudgetTurnView }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant="outline">
          day {turn.day} · {turn.phase}
        </Badge>
        <Badge variant="outline">round {turn.round}</Badge>
        <span className="text-xs tabular-nums text-muted-foreground">
          {formatChars(turn.promptChars)}
          {turn.maxPromptChars === undefined
            ? ''
            : ` of ${formatChars(turn.maxPromptChars)}`}{' '}
          chars
        </span>
        {turn.truncated === true ? (
          <Badge variant="destructive">cut to floor</Badge>
        ) : null}
      </div>
      {turn.trimmedSections === undefined ? null : (
        <p className="mt-1 text-xs text-muted-foreground">
          Trimmed in order: {turn.trimmedSections.join(' → ')}
        </p>
      )}
      {turn.budgetChars === undefined &&
      turn.toolSchemaChars === undefined &&
      turn.outputReserveChars === undefined ? null : (
        <p className="mt-1 text-[11px] text-muted-foreground tabular-nums">
          {[
            turn.budgetChars === undefined
              ? undefined
              : `budget ${formatChars(turn.budgetChars)}`,
            turn.toolSchemaChars === undefined
              ? undefined
              : `tool schemas ${formatChars(turn.toolSchemaChars)}`,
            turn.outputReserveChars === undefined
              ? undefined
              : `output reserve ${formatChars(turn.outputReserveChars)}`,
          ]
            .filter((part): part is string => part !== undefined)
            .join(' · ')}
        </p>
      )}
      <div className="mt-1 flex flex-wrap gap-1">
        {turn.alertsDropped === undefined ? null : (
          <Badge variant="outline">{turn.alertsDropped} alerts dropped</Badge>
        )}
        {turn.criticalAlertsDropped === undefined ? null : (
          <Badge variant="outline">
            {turn.criticalAlertsDropped} critical dropped
          </Badge>
        )}
        {turn.collapsedRounds === undefined ? null : (
          <Badge variant="outline">
            {turn.collapsedRounds} rounds collapsed
          </Badge>
        )}
        {(turn.droppedCriticalAlertIds ?? []).map((id, index) => {
          const tool = turn.droppedCriticalEnablingTools?.[index];
          return (
            <Badge key={`alert-${id}`} variant="outline">
              alert {id}
              {tool === undefined
                ? ''
                : ` → ${toolCapabilityLabel(tool)}`}
            </Badge>
          );
        })}
        {(turn.droppedDeadlineAlertIds ?? []).map((id) => (
          <Badge key={`deadline-${id}`} variant="outline">
            deadline {id}
          </Badge>
        ))}
        {(turn.droppedCriticalEnablingTools ?? []).map((tool) => (
          <Badge key={`tool-${tool}`} variant="outline">
            tool {toolCapabilityLabel(tool)}
          </Badge>
        ))}
      </div>
    </>
  );
}

/**
 * Delegate-the-Day budget review: what the advisor's window was, which trim
 * steps ran, and what they dropped. Reads only recorded turn evidence.
 */
function PromptBudgetPanel({
  budget,
}: {
  budget: PromptBudgetView | undefined;
}) {
  if (budget === undefined) {
    return (
      <Card size="sm">
        <CardContent>
          <p className="text-sm text-muted-foreground">
            No provider turns recorded yet, so there is no advisor view to
            review.
          </p>
        </CardContent>
      </Card>
    );
  }
  return (
    <Card size="sm">
      <CardContent className="space-y-3">
        <p className="text-[11px] text-muted-foreground">
          This is the AI advisor&apos;s prompt budget: how many characters fit
          in its context window each turn.
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline">budget: {budgetSourceLabel(budget)}</Badge>
          {budget.budgetChars === undefined ? null : (
            <Badge variant="outline">
              {formatChars(budget.budgetChars)} chars usable
            </Badge>
          )}
          {budget.contextTokens === null ? null : (
            <Badge variant="outline">
              {budget.contextTokens} context tokens
            </Badge>
          )}
          <Badge
            variant="outline"
            className={
              budget.degraded
                ? 'border-amber-500 text-amber-700'
                : undefined
            }
          >
            {budget.degraded
              ? 'Fallback window - the advisor saw less than usual (set an explicit budget in the run config to avoid this)'
              : 'Discovered window'}
          </Badge>
        </div>
        <p className="text-xs text-muted-foreground">
          Largest prompt {formatChars(budget.largestPromptChars)} chars over{' '}
          {budget.totalTurns} recorded turns.
        </p>
        {budget.turns.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No prompt trimming recorded - every turn fit its window.
          </p>
        ) : (
          <VirtualStack
            count={budget.turns.length}
            estimate={72}
            resetKey={String(budget.turns.length)}
            rowClassName="border-b pb-2 text-sm"
            maxHeight={320}
            renderRow={(index) => {
              const turn = budget.turns[index];
              return turn === undefined ? null : (
                <PromptBudgetRow turn={turn} />
              );
            }}
            keyOf={(index) => {
              const turn = budget.turns[index];
              return turn === undefined
                ? index
                : `${turn.day}-${turn.phase}-${turn.round}`;
            }}
          />
        )}
        {budget.truncatedTurns === 0 ? null : (
          <p className="text-xs text-destructive">
            {budget.truncatedTurns} turn(s) hit the usable floor and were cut
            with an explicit marker.
          </p>
        )}
      </CardContent>
    </Card>
  );
}

/** The seams a batch rollback would have to restore; none is published today. */
export const ROLLBACK_SEAMS = [
  'Identity',
  'Round counter',
  'Reflection counter',
  'Failure counts',
  'Locked calls',
  'Idempotency envelopes',
  'Transcript length',
  'Grid',
  'Store checkpoint',
] as const;

type RollbackSeam = (typeof ROLLBACK_SEAMS)[number];

/**
 * Evidence for one seam from the session and run views. A `current` value is
 * live; no seam publishes a before and after pair, so no restore outcome is
 * claimed.
 */
function seamEvidence(
  seam: RollbackSeam,
  evidence: {
    readonly session: SessionDetail['session'] | undefined;
    readonly snapshots: RunIntegrityView | undefined;
    readonly guards: TurnContext['guards'];
    readonly transcriptTotal: number | undefined;
  },
): string {
  const locks = evidence.guards?.locks ?? [];
  return match(seam)
    .with('Identity', () =>
      evidence.session === undefined ? 'not published' : 'current run ref',
    )
    .with('Round counter', () =>
      evidence.session === undefined
        ? 'not published'
        : `${evidence.session.roundsLeft} rounds left (current)`,
    )
    .with('Failure counts', () =>
      evidence.guards === undefined
        ? 'not published'
        : `${locks.reduce((sum, lock) => sum + lock.failures, 0)} live`,
    )
    .with('Locked calls', () =>
      evidence.guards === undefined
        ? 'not published'
        : `${locks.filter((lock) => lock.locked).length} live`,
    )
    .with('Transcript length', () =>
      evidence.transcriptTotal === undefined
        ? 'not published'
        : `${evidence.transcriptTotal} entries (current)`,
    )
    .with('Store checkpoint', () =>
      evidence.snapshots === undefined
        ? 'not published'
        : `snapshot ${evidence.snapshots.saveCursor.snapshotId} (current)`,
    )
    .otherwise(() => 'not published');
}

/** Committed snapshots newest first, with the latest marked and the branch source named. */
function SnapshotDrawer({
  snapshots,
  practice,
}: {
  snapshots: Resource<RunIntegrityView> | undefined;
  practice: boolean;
}) {
  const rows = snapshots?.data?.commitRows ?? [];
  const seenSnapshots = new Set<string>();
  const duplicateSnapshots = new Set<string>();
  for (const row of rows) {
    const key = `${row.tick}-${row.stateHash}`;
    if (seenSnapshots.has(key)) duplicateSnapshots.add(key);
    seenSnapshots.add(key);
  }
  return (
    <section aria-label="Committed snapshots" className="space-y-1">
      <h4 className="text-xs font-medium">Snapshots</h4>
      <ErrorState error={snapshots?.error} />
      {snapshots === undefined ? (
        <p className="text-xs text-muted-foreground">
          Snapshot evidence is not loaded in this view.
        </p>
      ) : snapshots.loading ? (
        <p className="text-xs text-muted-foreground">Loading snapshots…</p>
      ) : snapshots.data === undefined ? (
        <p className="text-xs text-muted-foreground">
          No committed snapshots are published for this run yet.
        </p>
      ) : (
        <>
          {rows.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No committed snapshots yet.
            </p>
          ) : (
            <VirtualStack
              tagName="ol"
              count={rows.length}
              estimate={38}
              resetKey={String(rows.length)}
              rowClassName="mb-1 flex flex-wrap items-baseline gap-1.5 rounded border px-2 py-1 text-xs"
              maxHeight={280}
              renderRow={(index) => {
                const row = rows[index];
                if (row === undefined) return null;
                const duplicate = duplicateSnapshots.has(
                  `${row.tick}-${row.stateHash}`,
                );
                return (
                  <>
                    <Badge variant={index === 0 ? 'secondary' : 'outline'}>
                      {index === 0 ? 'latest' : `#${row.seq}`}
                    </Badge>
                    {duplicate ? (
                      <Badge variant="destructive">duplicate</Badge>
                    ) : null}
                    <span className="tabular-nums">
                      day {row.day} · {row.phase}
                    </span>
                    <span className="text-muted-foreground">
                      tick {row.tick}
                    </span>
                    <span className="basis-full break-all font-mono text-[10px] text-muted-foreground">
                      {row.stateHash}
                    </span>
                  </>
                );
              }}
              keyOf={(index) => {
                const row = rows[index];
                return row === undefined
                  ? index
                  : `${row.seq}-${row.stateHash}`;
              }}
            />
          )}
          {rows.length === 0 ? null : (
            <p className="text-xs tabular-nums text-muted-foreground">
              Hash chain:{' '}
              {duplicateSnapshots.size === 0
                ? 'valid — all committed state hashes are unique'
                : `invalid — ${duplicateSnapshots.size} duplicate state hash${duplicateSnapshots.size === 1 ? '' : 'es'} found`}
            </p>
          )}
          <p className="text-xs tabular-nums text-muted-foreground">
            {snapshots.data.commitTotal > rows.length
              ? `Newest ${rows.length} of ${snapshots.data.commitTotal} committed snapshots. `
              : `${snapshots.data.commitTotal} committed snapshot(s). `}
            Save cursor: snapshot {snapshots.data.saveCursor.snapshotId} ·
            transcript {snapshots.data.saveCursor.transcriptId} · day log{' '}
            {snapshots.data.saveCursor.dayLogId}.
          </p>
        </>
      )}
      <p className="text-xs text-muted-foreground">
        {practice
          ? 'Branch source: the latest committed snapshot. Branch current phase in the play header starts a new practice run from it.'
          : 'Branching is a practice-run action; the play header offers Branch current phase only for practice runs.'}
      </p>
    </section>
  );
}

/** Live failure counts and phase locks; a restore has no before and after pair here. */
function GuardCounters({ guards }: { guards: TurnContext['guards'] }) {
  const locks = guards?.locks ?? [];
  if (locks.length === 0) {
    return (
      <p className="text-xs text-muted-foreground">
        Strikes and locked calls: none recorded for this phase. The session view
        publishes live counts only, so a restore cannot be checked for keeping
        them.
      </p>
    );
  }
  const failures = locks.reduce((sum, lock) => sum + lock.failures, 0);
  const locked = locks.filter((lock) => lock.locked).length;
  return (
    <div className="space-y-1">
      <p className="text-xs tabular-nums text-muted-foreground">
        {failures} identical failure(s) · {locked} locked call(s)
      </p>
      <ul className="space-y-1">
        {locks.map((lock) => (
          <li
            key={lock.tool}
            className="flex flex-wrap items-center gap-1.5 text-xs"
          >
            <span className="font-mono">{lock.tool}</span>
            <Badge variant="outline">{lock.failures} failure(s)</Badge>
            <Badge variant={lock.locked ? 'destructive' : 'outline'}>
              {lock.locked ? 'locked' : 'open'}
            </Badge>
            <span className="text-muted-foreground">
              clears in {lock.clearingPhase}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-muted-foreground">
        Before and after across a restore: not published - the session view
        carries the live counts only.
      </p>
    </div>
  );
}

/**
 * Rollback evidence for one session. It shows the snapshots and counters the
 * run and session views publish, and marks every seam without a before and
 * after value, never a restored badge for a seam that was not enumerated.
 */
export function RollbackPanel({
  detail,
  snapshots,
  guards,
  transcript,
}: {
  detail: SessionDetail | undefined;
  snapshots?: Resource<RunIntegrityView>;
  guards?: TurnContext['guards'];
  transcript?: Resource<TranscriptView>;
}) {
  const session = detail?.session;
  const transcriptTotal = transcript?.data?.total;
  return (
    <Card size="sm">
      <CardContent className="space-y-3 text-sm">
        <p className="text-xs text-muted-foreground">
          What a failed batch would put back. Each human session is its own run
          store, so two sessions are two farms rather than two writers on one
          farm; a shared-farm batch rollback does not exist to show.
        </p>
        {session === undefined ? (
          <p className="text-muted-foreground">Loading session…</p>
        ) : (
          <dl className="grid gap-x-4 gap-y-1 text-xs md:grid-cols-2">
            <dt className="text-muted-foreground">Run</dt>
            <dd className="break-all font-mono">{session.runRef}</dd>
            <dt className="text-muted-foreground">Status</dt>
            <dd>{session.status}</dd>
            <dt className="text-muted-foreground">Day and phase</dt>
            <dd>
              {session.day} · {session.phase}
            </dd>
            <dt className="text-muted-foreground">Rounds left</dt>
            <dd className="tabular-nums">{session.roundsLeft}</dd>
            <dt className="text-muted-foreground">Cash</dt>
            <dd className="tabular-nums">{money(session.cashCents)}</dd>
            <dt className="text-muted-foreground">Debt</dt>
            <dd className="tabular-nums">{money(session.debtCents)}</dd>
            <dt className="text-muted-foreground">NAV</dt>
            <dd className="tabular-nums">
              {session.navCents === undefined
                ? 'not published'
                : money(session.navCents)}
            </dd>
            <dt className="text-muted-foreground">Practice</dt>
            <dd>{session.practice ? 'yes' : 'no'}</dd>
            <dt className="text-muted-foreground">Resumable</dt>
            <dd>{session.resumable ? 'yes' : 'no'}</dd>
            <dt className="text-muted-foreground">Ruleset</dt>
            <dd>{session.rulesetId ?? 'not published'}</dd>
            <dt className="text-muted-foreground">Catalog pin</dt>
            <dd className="break-all font-mono">
              {session.catalogHash ?? 'not published'}
            </dd>
          </dl>
        )}
        <SnapshotDrawer
          snapshots={snapshots}
          practice={session?.practice === true}
        />
        <section aria-label="Rollback seams" className="space-y-1">
          <h4 className="text-xs font-medium">Seam checklist</h4>
          <ul className="flex flex-wrap gap-1">
            {ROLLBACK_SEAMS.map((seam) => (
              <li key={seam}>
                <Badge variant="outline">
                  {seam}:{' '}
                  {seamEvidence(seam, {
                    session,
                    snapshots: snapshots?.data,
                    guards,
                    transcriptTotal,
                  })}
                </Badge>
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            Snapshots are written per phase, not per batch, and restore is used
            only by resume and branch. Rows marked current are live values; no
            seam publishes a before and after pair, so no seam outcome is
            claimed.
          </p>
        </section>
        <section aria-label="Monotonic counters" className="space-y-1">
          <h4 className="text-xs font-medium">Monotonic counters</h4>
          <GuardCounters guards={guards} />
        </section>
        <section aria-label="Rollback result" className="space-y-1">
          <h4 className="text-xs font-medium">Rollback result and diff</h4>
          <p className="text-xs text-muted-foreground">
            {transcriptTotal === undefined
              ? 'Current transcript length: not published.'
              : `Current transcript length: ${transcriptTotal} entries.`}{' '}
            A failed batch leaves no rollback finding, and the transcript limit
            and a second transcript point are not published, so lost or
            duplicated lines cannot be diffed.
          </p>
        </section>
      </CardContent>
    </Card>
  );
}

function ChainRow({ label, value }: { label: string; value: string }) {
  return (
    <p className="flex flex-wrap items-baseline gap-1.5">
      <span className="text-muted-foreground">{label}:</span>
      <span className="break-all font-mono">{value}</span>
    </p>
  );
}

/**
 * Chain map over the persisted community complaint chain. Hop rows come from
 * the notice ids the engine recorded; the inspector and break card mark a
 * value the slice does not publish instead of reconstructing it.
 */
function ChainMapPanel({ community }: { community: unknown }) {
  const hops = complaintChainHops(community);
  const [picked, setPicked] = useState<string | undefined>();
  const hop = hops.find((entry) => entry.carrierId === picked);
  const plan =
    hop === undefined ? undefined : complaintBreakPlan(hops, hop.carrierId);
  return (
    <div className="space-y-3">
      <Card size="sm">
        <CardContent className="space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <h3 className="text-sm font-semibold">Failure chain</h3>
            <Badge variant="outline">{hops.length} hop(s)</Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            One row per persisted complaint notice. A hop is drawn only from an
            id the engine recorded; two failures on the same day are never
            merged into one arrow.
          </p>
          {hops.length === 0 ? (
            <p className="rounded border p-3 text-sm text-muted-foreground">
              No chain yet. It appears when a local failure reaches a second
              entity.
            </p>
          ) : (
            <VirtualStack
              tagName="ol"
              count={hops.length}
              estimate={57}
              resetKey={String(hops.length)}
              rowClassName="pb-1"
              maxHeight={320}
              renderRow={(index) => {
                const entry = hops[index];
                if (entry === undefined) return null;
                const selected = entry.carrierId === hop?.carrierId;
                return (
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setPicked(entry.carrierId)}
                    className={`flex w-full flex-wrap items-baseline gap-1.5 rounded border px-2 py-1 text-left text-xs hover:bg-muted ${
                      selected ? 'border-foreground bg-muted' : ''
                    }`}
                  >
                    <span className="font-mono">
                      {entry.from} → {entry.to}
                    </span>
                    <span className="text-muted-foreground">
                      cause {entry.cause}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      day {entry.day} · year {entry.yearIndex}
                    </span>
                    <span className="basis-full break-all font-mono text-[10px] text-muted-foreground">
                      {entry.carrierId}
                    </span>
                  </button>
                );
              }}
              keyOf={(index) => hops[index]?.carrierId ?? index}
            />
          )}
        </CardContent>
      </Card>

      {hop === undefined || plan === undefined ? (
        <p className="text-[11px] text-muted-foreground">
          Pick a hop to inspect its carrier, reader and break.
        </p>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          <Card size="sm">
            <CardContent className="space-y-1 text-xs">
              <h3 className="text-xs font-semibold">Hop inspector</h3>
              <ChainRow label="Carrier id" value={hop.carrierId} />
              <ChainRow label="Carrier" value={hop.code} />
              <ChainRow label="Reader" value={hop.to} />
              <ChainRow label="Cause" value={hop.cause} />
              <ChainRow
                label="First day"
                value={`day ${hop.day} · year ${hop.yearIndex}`}
              />
              <ChainRow
                label="Standing delta"
                value={String(hop.standingDelta)}
              />
              <p className="text-muted-foreground">
                Severity: not reported for a complaint hop.
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardContent className="space-y-1 text-xs">
              <h3 className="text-xs font-semibold">Break card</h3>
              <p className="text-muted-foreground">
                No paid break action or quote is published for a filed
                complaint; the standing debit is already settled.
              </p>
              <ChainRow label="Stops" value={plan.stoppedHopIds.join(', ')} />
              <ChainRow
                label="Keeps running"
                value={
                  plan.continuingHopIds.length === 0
                    ? 'no other hop published'
                    : plan.continuingHopIds.join(', ')
                }
              />
              <p className="text-muted-foreground">
                Residual damage: not published.
              </p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}

export function HistoryDesk({ context, detail }: DeskProps) {
  const runRef = context.session.runRef;
  const [tab, setTab] = useState<HistoryTab>('transcript');
  const [offset, setOffset] = useState(0);
  const [query, setQuery] = useState('');
  const transcript = useResource<TranscriptView>(
    () => api.getTranscript(runRef, { offset, limit: PAGE_SIZE }),
    [runRef, offset],
  );
  const timeline = useResource<TimelineView>(
    () => api.getTimeline(runRef),
    [runRef],
  );
  const integrity = useResource<RunIntegrityView>(
    () => api.getRunIntegrity(runRef),
    [runRef],
  );
  const summaryHref = `/runs?run=${encodeURIComponent(runRef)}&tab=summary`;
  const chips = [
    { label: 'Transcript entries', value: transcript.data?.total },
    { label: 'Provider turns', value: transcript.data?.providerTurnCount },
    { label: 'Timeline entries', value: timeline.data?.entries.length },
    {
      label: 'Inbox messages',
      value: detail === undefined ? undefined : (detail.inbox?.length ?? 0),
    },
    {
      label: 'Console calls',
      value:
        detail === undefined ? undefined : (detail.console?.calls.length ?? 0),
    },
  ];

  return (
    <section aria-label="Run history" className="space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        {chips.map((chip) => (
          <StatChip key={chip.label} label={chip.label} value={chip.value} />
        ))}
        <a
          href={summaryHref}
          className="ml-auto text-xs text-primary underline-offset-4 hover:underline"
        >
          Open run summary
        </a>
      </header>

      <div
        role="tablist"
        aria-label="History sections"
        className="flex flex-wrap gap-1"
      >
        {TABS.map((entry) => (
          <button
            key={entry.id}
            id={`history-tab-${entry.id}`}
            type="button"
            role="tab"
            aria-selected={tab === entry.id}
            aria-controls={`history-panel-${entry.id}`}
            onClick={() => setTab(entry.id)}
            className={`rounded border px-2 py-1 text-xs ${
              tab === entry.id
                ? 'bg-foreground text-background'
                : 'hover:bg-muted'
            }`}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div
        id={`history-panel-${tab}`}
        role="tabpanel"
        aria-labelledby={`history-tab-${tab}`}
      >
        {tab === 'transcript' ? (
          <TranscriptPanel
            transcript={transcript}
            offset={offset}
            onOffset={setOffset}
            query={query}
            onQuery={setQuery}
          />
        ) : tab === 'prompt-budget' ? (
          <PromptBudgetPanel budget={transcript.data?.promptBudget} />
        ) : tab === 'timeline' ? (
          <TimelinePanel timeline={timeline} />
        ) : tab === 'chains' ? (
          <ChainMapPanel community={context.desks?.community?.standing} />
        ) : tab === 'inbox' ? (
          <InboxPanel detail={detail} />
        ) : tab === 'console' ? (
          <SessionConsolePanel detail={detail} />
        ) : (
          <RollbackPanel
            detail={detail}
            snapshots={integrity}
            guards={context.guards}
            transcript={transcript}
          />
        )}
      </div>
    </section>
  );
}
