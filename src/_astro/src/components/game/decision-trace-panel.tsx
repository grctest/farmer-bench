import type { FocusEvent } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import { Timeline, type TimelineItem } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  buildDecisionTrace,
  type DecisionTraceGroup,
  domainOfTool,
  recentErroredDecisions,
  traceSummary,
} from '@/game/decision-trace';
import { asRecord } from '@/game/format';
import { explainCode } from '@/game/language';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Decision trace panel]]
export interface TraceDelta {
  readonly key: string;
  readonly label: string;
  readonly before?: number;
  readonly after?: number;
  readonly delta?: number;
  readonly unit?: string;
}

export interface TraceCall {
  readonly id: string;
  readonly tool: string;
  readonly label: string;
  readonly domain: string;
  readonly rejected: boolean;
  readonly errorCode?: string;
  readonly explanation?: string;
  readonly deltas?: readonly TraceDelta[];
  readonly rolledBack?: boolean;
  readonly dedupeOutcome?: string;
}

export interface TraceRound {
  readonly key: string;
  readonly round?: number;
  readonly phase?: string;
  readonly tick?: number;
  readonly day?: number;
  readonly calls: readonly TraceCall[];
  readonly rejected: number;
}

export function humanizeTool(tool: string): string {
  const trimmed = tool.trim();
  if (trimmed === '') return 'Unknown tool';
  const open = trimmed.indexOf('(');
  const base = open === -1 ? trimmed : trimmed.slice(0, open);
  const suffix = open === -1 ? '' : trimmed.slice(open);
  const words = base.replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
  if (words === '') return trimmed;
  return `${words.charAt(0).toUpperCase()}${words.slice(1)}${suffix}`;
}

function numberAt(
  record: Record<string, unknown>,
  key: string,
): number | undefined {
  const value = record[key];
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function stringAt(
  record: Record<string, unknown>,
  key: string,
): string | undefined {
  const value = record[key];
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

interface ParsedTraceEntry {
  readonly toolCalls: readonly string[];
  readonly errorCode?: string;
  readonly round?: number;
  readonly tick?: number;
  readonly day?: number;
  readonly phase?: string;
  readonly deltas: readonly TraceDelta[];
  readonly rolledBack?: boolean;
  readonly dedupeOutcome?: string;
}

function parseDelta(value: unknown): TraceDelta | undefined {
  const record = asRecord(value);
  const key = stringAt(record, 'key');
  const label = stringAt(record, 'label');
  if (key === undefined || label === undefined) return undefined;
  const before = numberAt(record, 'before');
  const after = numberAt(record, 'after');
  const delta = numberAt(record, 'delta');
  const unit = stringAt(record, 'unit');
  return {
    key,
    label,
    ...(before === undefined ? {} : { before }),
    ...(after === undefined ? {} : { after }),
    ...(delta === undefined ? {} : { delta }),
    ...(unit === undefined ? {} : { unit }),
  };
}

function parseTraceEntry(value: unknown): ParsedTraceEntry {
  const record = asRecord(value);
  const rawCalls = record['toolCalls'];
  const toolCalls = Array.isArray(rawCalls)
    ? rawCalls.filter(
        (call: unknown): call is string =>
          typeof call === 'string' && call.trim() !== '',
      )
    : [];
  const rawDeltas = record['deltas'];
  const deltas = Array.isArray(rawDeltas)
    ? rawDeltas
        .map(parseDelta)
        .filter((delta): delta is TraceDelta => delta !== undefined)
    : [];
  return {
    toolCalls,
    errorCode: stringAt(record, 'errorCode'),
    round: numberAt(record, 'round'),
    tick: numberAt(record, 'tick'),
    day: numberAt(record, 'day'),
    phase: stringAt(record, 'phase'),
    deltas,
    ...(record['rolledBack'] === true ? { rolledBack: true } : {}),
    ...(stringAt(record, 'dedupeOutcome') === undefined
      ? {}
      : { dedupeOutcome: stringAt(record, 'dedupeOutcome') }),
  };
}

interface MutableRound {
  readonly key: string;
  readonly round?: number;
  readonly phase?: string;
  readonly tick?: number;
  readonly day?: number;
  readonly calls: TraceCall[];
  rejected: number;
}

export function buildRoundTrace(
  entries: readonly unknown[],
): readonly TraceRound[] {
  const rounds = new Map<string, MutableRound>();

  entries.forEach((value, index) => {
    const entry = parseTraceEntry(value);
    if (entry.toolCalls.length === 0 && entry.errorCode === undefined) return;
    const key = [
      entry.round ?? '-',
      entry.phase ?? '-',
      entry.tick ?? '-',
      entry.day ?? '-',
    ].join('|');
    let round = rounds.get(key);
    if (round === undefined) {
      round = {
        key,
        ...(entry.round === undefined ? {} : { round: entry.round }),
        ...(entry.phase === undefined ? {} : { phase: entry.phase }),
        ...(entry.tick === undefined ? {} : { tick: entry.tick }),
        ...(entry.day === undefined ? {} : { day: entry.day }),
        calls: [],
        rejected: 0,
      };
      rounds.set(key, round);
    }
    const tools =
      entry.toolCalls.length === 0 ? ['(no tool call)'] : entry.toolCalls;
    tools.forEach((tool, toolIndex) => {
      const rejected = entry.errorCode !== undefined;
      round.calls.push({
        id: `${index}-${toolIndex}-${tool}`,
        tool,
        label: humanizeTool(tool),
        domain: domainOfTool(tool),
        rejected,
        ...(rejected
          ? {
              errorCode: entry.errorCode,
              explanation: explainCode(entry.errorCode),
            }
          : {}),
        ...(toolIndex === 0 && entry.deltas.length > 0
          ? { deltas: entry.deltas }
          : {}),
        ...(entry.rolledBack === true ? { rolledBack: true } : {}),
        ...(entry.dedupeOutcome === undefined
          ? {}
          : { dedupeOutcome: entry.dedupeOutcome }),
      });
      if (rejected) round.rejected += 1;
    });
  });

  return [...rounds.values()];
}

export function roundSummary(round: TraceRound): string {
  const calls = round.calls.length;
  return `${calls} call${calls === 1 ? '' : 's'} · ${round.rejected} rejected`;
}

const ROUND_ROW_HEIGHT = 140;

type RoundRowData = { readonly rounds: readonly TraceRound[] };

function RoundRow({
  index,
  rounds,
  style,
  ariaAttributes,
}: RowComponentProps<RoundRowData>) {
  const round = rounds[index];
  if (round === undefined) return null;
  return (
    <li {...ariaAttributes} style={style} className="pb-3">
      <RoundCard round={round} />
    </li>
  );
}

export function DecisionTracePanel({
  entries,
}: {
  entries: readonly unknown[];
}) {
  const groups = buildDecisionTrace(entries);
  const rounds = buildRoundTrace(entries);
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: ROUND_ROW_HEIGHT,
    key: rounds.length,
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
  const errored: readonly TimelineItem[] = recentErroredDecisions(entries).map(
    (decision) => ({
      id: decision.id,
      title: `${humanizeTool(decision.tool)} · ${decision.errorCode}`,
      at:
        decision.tick === undefined
          ? undefined
          : `t${decision.tick}${decision.day === undefined ? '' : ` · day ${decision.day}`}${decision.phase === undefined ? '' : ` · ${decision.phase}`}`,
      detail: decision.summary,
      tone: 'danger',
    }),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Decision trace</CardTitle>
        <CardDescription>
          Tool decisions grouped by round, with rejected calls explained in
          plain language.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {rounds.length === 0 ? (
          <p className="text-muted-foreground">
            {entries.length === 0
              ? 'No transcript entries yet, so there are no decisions to trace.'
              : 'These transcript entries have no tool calls to trace.'}
          </p>
        ) : (
          <>
            <p className="font-mono text-xs text-muted-foreground">
              {traceSummary(groups)}
            </p>
            <List
              tagName="ol"
              aria-label="Decisions by round"
              rowCount={rounds.length}
              rowHeight={rowHeight}
              rowComponent={RoundRow}
              rowProps={{ rounds }}
              rowKey={(index, data) => data.rounds[index]?.key ?? index}
              defaultHeight={480}
              style={{ maxHeight: 480 }}
              overscanCount={3}
              listRef={listRef}
              onFocus={keepFocusedRowVisible}
            />
            {groups.length === 0 ? null : (
              <details className="rounded-lg border p-2">
                <summary className="cursor-pointer text-xs text-muted-foreground">
                  Domain overview
                </summary>
                <div className="mt-2 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {groups.map((group) => (
                    <DomainCard key={group.domain} group={group} />
                  ))}
                </div>
              </details>
            )}
            {errored.length === 0 ? null : (
              <div className="pt-1">
                <h4 className="mb-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                  Recent errors
                </h4>
                <Timeline
                  items={errored}
                  label="Recent errored decisions"
                  emptyLabel="No errored decisions."
                />
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function RoundCard({ round }: { round: TraceRound }) {
  return (
    <div className="rounded-lg border bg-card p-3">
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold">
          {round.round === undefined ? 'Round' : `Round ${round.round}`}
        </h3>
        {round.phase === undefined ? null : (
          <Badge variant="outline">{round.phase}</Badge>
        )}
        {round.tick === undefined ? null : (
          <Badge variant="outline" className="tabular-nums">
            t{round.tick}
          </Badge>
        )}
        {round.day === undefined ? null : (
          <span className="text-[10px] text-muted-foreground">
            day {round.day}
          </span>
        )}
      </header>
      <p className="mt-1 text-xs tabular-nums text-muted-foreground">
        {roundSummary(round)}
      </p>
      <ul className="mt-2 space-y-1">
        {round.calls.map((call) => (
          <CallRow key={call.id} call={call} />
        ))}
      </ul>
    </div>
  );
}

function deltaValue(
  value: number | undefined,
  unit: string | undefined,
): string {
  if (value === undefined) return '';
  return unit === 'USD' ? money(value) : String(value);
}

function deltaChange(delta: TraceDelta): string {
  if (delta.delta === undefined) return '';
  if (delta.unit === 'USD') {
    return `${delta.delta > 0 ? '+' : ''}${money(delta.delta)}`;
  }
  const sign = delta.delta > 0 ? '+' : '';
  return `${sign}${delta.delta}${delta.unit === undefined ? '' : ` ${delta.unit}`}`;
}

function deltaLine(delta: TraceDelta): string {
  const before = deltaValue(delta.before, delta.unit);
  const after = deltaValue(delta.after, delta.unit);
  const change = deltaChange(delta);
  return `${delta.label} ${before} → ${after}${change === '' ? '' : ` (${change})`}`;
}

function CallRow({ call }: { call: TraceCall }) {
  return (
    <li className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-b border-border/50 py-1 text-xs last:border-b-0">
      <span className="font-medium">{call.label}</span>
      {call.tool === call.label ? null : (
        <span className="font-mono text-[10px] text-muted-foreground">
          {humanizeTool(call.tool)}
        </span>
      )}
      {call.rejected ? (
        <>
          <Badge variant="destructive">rejected</Badge>
          <span className="font-mono text-[10px]">{call.errorCode}</span>
          <span className="basis-full text-muted-foreground">
            {call.explanation}
          </span>
        </>
      ) : null}
      {call.rolledBack === true ? (
        <Badge variant="outline">rolled back</Badge>
      ) : null}
      {call.dedupeOutcome === undefined ? null : (
        <Badge variant="secondary">dedupe: {call.dedupeOutcome}</Badge>
      )}
      {call.deltas === undefined || call.deltas.length === 0 ? null : (
        <span className="flex basis-full flex-wrap gap-x-2 gap-y-0.5 text-[10px] text-muted-foreground">
          {call.deltas.map((delta) => (
            <span
              key={delta.key}
              className="tabular-nums"
              title={delta.key}
            >
              {deltaLine(delta)}
            </span>
          ))}
        </span>
      )}
    </li>
  );
}

function DomainCard({ group }: { group: DecisionTraceGroup }) {
  return (
    <section
      aria-label={`${group.domain} decisions`}
      className="rounded-lg border bg-card p-3"
    >
      <header className="flex flex-wrap items-center gap-2">
        <h3 className="text-sm font-semibold capitalize">{group.domain}</h3>
        <Badge variant="outline" className="tabular-nums">
          {group.decisions} decision{group.decisions === 1 ? '' : 's'}
        </Badge>
        {group.errors === 0 ? null : (
          <Badge variant="destructive" className="tabular-nums">
            {group.errors} error{group.errors === 1 ? '' : 's'}
          </Badge>
        )}
        {group.firstDay === undefined ? null : (
          <span className="ml-auto text-[10px] text-muted-foreground">
            day {group.firstDay}
            {group.lastDay === undefined || group.lastDay === group.firstDay
              ? ''
              : `–${group.lastDay}`}
          </span>
        )}
      </header>
      {group.tools.length === 0 ? (
        <p className="mt-1 text-xs text-muted-foreground">
          Errors without a recorded tool call.
        </p>
      ) : (
        <table className="mt-2 w-full text-xs tabular-nums">
          <caption className="sr-only">
            Tool calls in the {group.domain} domain
          </caption>
          <thead>
            <tr className="border-b text-left text-muted-foreground">
              <th scope="col" className="py-1 font-medium">
                Tool
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Calls
              </th>
              <th scope="col" className="py-1 text-right font-medium">
                Errors
              </th>
            </tr>
          </thead>
          <tbody>
            {group.tools.map((tool) => (
              <tr key={tool.name} className="border-b border-border/50">
                <th
                  scope="row"
                  className="py-1 text-left font-normal"
                >
                  {humanizeTool(tool.name)}
                </th>
                <td className="py-1 text-right">{tool.count}</td>
                <td
                  className={`py-1 text-right ${
                    tool.errors > 0 ? 'text-destructive' : ''
                  }`}
                >
                  {tool.errors}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
