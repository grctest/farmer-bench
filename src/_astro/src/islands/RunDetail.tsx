import { type FocusEvent, useEffect, useState } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import { api } from '@/api/client';
import {
  $replay,
  $runDetail,
  replayLimit,
  replayOffset,
  selectedRunRef,
} from '@/api/queries';
import type {
  FrameDiffView,
  ReplayStateView,
  RunDetail as RunDetailView,
  TimelineView,
  TranscriptView,
  VerifyRunView,
} from '@/api/types.ts';
import { ErrorState } from '@/components/common/states';
import { DecisionTracePanel } from '@/components/game/decision-trace-panel';
import { EvidenceCard } from '@/components/play/evidence-card';
import { ReleasePanel } from '@/components/play/release-panel';
import { replayFrameHashLabel } from '@/game/replay-hash';
import { runOutcomeReadout } from '@/game/run-outcome';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { type Resource, useResource } from '@/hooks/use-resource';
import { useStore } from '@/hooks/use-store';
import { money, shortTime, titleCase } from '@/lib/format';
import type { RunTab } from '@/lib/route-query';

// @lat: [[web-client#Web client#Islands and pages#Run detail screen]]
const TABS: readonly RunTab[] = [
  'summary',
  'replay',
  'timeline',
  'report',
  'transcript',
];

const TRANSCRIPT_LIMIT = 50;

const TRANSCRIPT_ROW_HEIGHT = 68;
const TIMELINE_ROW_HEIGHT = 52;

function focusedRowIndex(target: EventTarget | null): number | undefined {
  if (!(target instanceof Element)) return undefined;
  const position = target
    .closest('[aria-posinset]')
    ?.getAttribute('aria-posinset');
  if (position === null || position === undefined) return undefined;
  const index = Number(position) - 1;
  return Number.isInteger(index) && index >= 0 ? index : undefined;
}

type TranscriptRowData = {
  readonly entries: TranscriptView['entries'];
};

function TranscriptRow({
  index,
  entries,
  style,
  ariaAttributes,
}: RowComponentProps<TranscriptRowData>) {
  const entry = entries[index];
  if (entry === undefined) return null;
  return (
    <li {...ariaAttributes} style={style} className="border-b pb-2">
      <div className="flex flex-wrap gap-2">
        <Badge variant="outline">t{entry.tick}</Badge>
        <Badge variant="outline">{entry.phase}</Badge>
        <Badge variant="outline">round {entry.round}</Badge>
        {entry.errorCode === null ? null : (
          <Badge variant="destructive">{entry.errorCode}</Badge>
        )}
      </div>
      <p className="mt-1 font-mono text-xs">
        {entry.toolCalls.length === 0
          ? '(no tool calls)'
          : entry.toolCalls.join(', ')}
      </p>
    </li>
  );
}

type TimelineRowData = {
  readonly entries: TimelineView['entries'];
};

function TimelineRow({
  index,
  entries,
  style,
  ariaAttributes,
}: RowComponentProps<TimelineRowData>) {
  const entry = entries[index];
  if (entry === undefined) return null;
  return (
    <li {...ariaAttributes} style={style} className="flex gap-3 border-b pb-2">
      <span className="w-20 shrink-0 font-mono text-xs text-muted-foreground">
        t{entry.tick}
      </span>
      <Badge variant="outline">{entry.kind}</Badge>
      <span>
        {entry.day === undefined
          ? ''
          : `day ${entry.day} ${entry.phase ?? ''} · `}
        {entry.summary}
      </span>
    </li>
  );
}

export function RunDetail({
  runRef,
  tab,
  onTab,
  onBack,
}: {
  runRef: string;
  tab: RunTab;
  onTab: (tab: RunTab) => void;
  onBack: () => void;
}) {
  useEffect(() => {
    selectedRunRef.set(runRef);
  }, [runRef]);
  const detail = useStore($runDetail);
  const [transcriptOffset, setTranscriptOffset] = useState(0);
  const transcript = useResource<TranscriptView>(
    () =>
      api.getTranscript(runRef, {
        offset: transcriptOffset,
        limit: TRANSCRIPT_LIMIT,
      }),
    [runRef, transcriptOffset],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Button variant="outline" size="sm" onClick={onBack}>
          Back to runs
        </Button>
        <h1 className="font-mono text-sm">{runRef.slice(0, 24)}…</h1>
        {detail.data === undefined ? null : (
          <>
            <Badge variant="outline">{detail.data.item.provider}</Badge>
            <Badge variant="outline">{detail.data.item.modelKey}</Badge>
            <Badge variant="secondary">
              {detail.data.item.outcome ?? detail.data.item.status ?? 'running'}
            </Badge>
          </>
        )}
      </div>

      <div className="flex flex-wrap gap-1 border-b">
        {TABS.map((entry) => (
          <button
            key={entry}
            type="button"
            onClick={() => onTab(entry)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm capitalize ${
              entry === tab
                ? 'border-foreground font-medium'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {entry}
          </button>
        ))}
      </div>

      {detail.data === undefined ? (
        detail.error === undefined ? (
          <p className="text-sm text-muted-foreground">Loading run…</p>
        ) : (
          <ErrorState error={detail.error} />
        )
      ) : tab === 'summary' ? (
        <SummaryPanel detail={detail.data} runRef={runRef} />
      ) : tab === 'replay' ? (
        <ReplayPanel runRef={runRef} />
      ) : tab === 'timeline' ? (
        <TimelinePanel runRef={runRef} transcript={transcript} />
      ) : tab === 'report' ? (
        <ReportPanel runRef={runRef} />
      ) : (
        <TranscriptPanel
          transcript={transcript}
          offset={transcriptOffset}
          onOffset={setTranscriptOffset}
        />
      )}
    </div>
  );
}

function SummaryPanel({
  detail,
  runRef,
}: {
  detail: RunDetailView;
  runRef: string;
}) {
  const [verify, setVerify] = useState<VerifyRunView | undefined>(undefined);
  const [verifyError, setVerifyError] = useState<unknown>(undefined);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Identity</CardTitle>
          <CardDescription>Run and artifact status.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          <Row label="Provider" value={detail.item.provider} />
          <Row label="Model key" value={detail.item.modelKey} />
          <Row label="Run id" value={detail.item.runId} mono />
          <Row label="Season" value={detail.item.seasonId ?? '—'} mono />
          {(() => {
            const outcome = runOutcomeReadout(detail.item);
            return (
              <Row
                label="Outcome"
                value={
                  outcome.reason === undefined
                    ? outcome.label
                    : `${outcome.label} — ${outcome.reason}`
                }
              />
            );
          })()}
          <Row label="Created" value={shortTime(detail.item.createdAt)} />
          <Row label="Snapshots" value={String(detail.snapshotCount)} />
          {detail.latest === undefined ? null : (
            <Row
              label="Latest frame"
              value={`tick ${detail.latest.tick} · day ${detail.latest.day} · ${detail.latest.phase}`}
            />
          )}
          {detail.gridStatus === undefined ? null : (
            <Row
              label="Grid records"
              value={`${detail.gridStatus.records} across ${detail.gridStatus.fields} fields`}
            />
          )}
          <div className="flex flex-wrap gap-1 pt-2">
            {detail.item.hasManifest ? (
              <Badge variant="outline">manifest</Badge>
            ) : null}
            {detail.item.hasArchive ? (
              <Badge variant="outline">archive</Badge>
            ) : null}
            {detail.item.hasResultCard ? (
              <Badge variant="outline">result card</Badge>
            ) : null}
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setVerifyError(undefined);
              void api.verifyRun(runRef).then(setVerify).catch(setVerifyError);
            }}
          >
            Verify (read-only)
          </Button>
          <ErrorState error={verifyError} />
          {verify === undefined ? null : (
            <div className="text-sm">
              <Badge variant={verify.ok ? 'secondary' : 'destructive'}>
                {verify.ok ? 'verified' : 'verification failed'}
              </Badge>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                <li>manifest: {String(verify.checks.manifest)}</li>
                <li>archive: {String(verify.checks.archive)}</li>
                <li className="flex flex-wrap items-center gap-1 font-mono text-xs">
                  <span>
                    state:{' '}
                    {verify.checks.stateHash === undefined ||
                    verify.checks.stateHash === null
                      ? '—'
                      : `${verify.checks.stateHash.slice(0, 12)}…`}
                  </span>
                  {verify.checks.stateHash === undefined ||
                  verify.checks.stateHash === null ? null : (
                    <button
                      type="button"
                      className="fb-focus rounded border px-1 py-0.5 text-[10px] font-sans hover:bg-muted"
                      onClick={() => {
                        const hash = verify.checks.stateHash;
                        if (hash !== undefined && hash !== null) {
                          void navigator.clipboard?.writeText(hash);
                        }
                      }}
                    >
                      copy
                    </button>
                  )}
                </li>
              </ul>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Verification is read-only: the farm state did not change.
              </p>
              <RunIntegrityTabs runRef={runRef} verify={verify} />
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Score</CardTitle>
          <CardDescription>NAV components in integer cents.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {detail.score === undefined ? (
            <p className="text-muted-foreground">No score recorded yet.</p>
          ) : (
            <>
              <Row label="Outcome" value={detail.score.outcome} />
              <Row label="Profitable" value={String(detail.score.profitable)} />
              <Row label="Profit" value={money(detail.score.profitCents)} />
              <Row
                label="Opening NAV"
                value={money(detail.score.opening['total'])}
              />
              <Row
                label="Terminal NAV"
                value={money(detail.score.terminal['total'])}
              />
              <details className="pt-2">
                <summary className="cursor-pointer text-muted-foreground">
                  Terminal breakdown
                </summary>
                <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1">
                  {Object.entries(detail.score.terminal)
                    .sort(([left], [right]) => left.localeCompare(right))
                    .map(([key, value]) => (
                      <div key={key} className="contents">
                        <dt className="text-muted-foreground">
                          {titleCase(key)}
                        </dt>
                        <dd className="text-right tabular-nums">
                          {money(value)}
                        </dd>
                      </div>
                    ))}
                </dl>
              </details>
            </>
          )}
        </CardContent>
      </Card>

      {detail.manifest === undefined ? null : (
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Manifest</CardTitle>
            <CardDescription>
              Local artifact metadata. No seed is exposed.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 text-sm md:grid-cols-2">
            <Row label="Run id" value={detail.manifest.runId} mono />
            <Row label="Created" value={shortTime(detail.manifest.createdAt)} />
            <Row label="Ruleset" value={detail.manifest.rulesetId ?? '—'} />
            <Row label="Difficulty" value={detail.manifest.difficulty ?? '—'} />
            <Row
              label="Observability"
              value={detail.manifest.observabilityLevel ?? '—'}
            />
            <Row
              label="Perturbation"
              value={detail.manifest.perturbationProfile ?? '—'}
            />
            <Row
              label="Catalog hash"
              value={detail.manifest.catalogHash}
              mono
            />
            <Row label="State hash" value={detail.manifest.stateHash} mono />
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function ReplayPanel({ runRef }: { runRef: string }) {
  const replay = useStore($replay);
  const offset = useStore(replayOffset);
  const limit = useStore(replayLimit);
  const frames = replay.data?.frames ?? [];
  const [selected, setSelected] = useState(0);
  const [state, setState] = useState<ReplayStateView | undefined>(undefined);
  const [diff, setDiff] = useState<FrameDiffView | undefined>(undefined);
  const [diffFrom, setDiffFrom] = useState(0);
  const [diffTo, setDiffTo] = useState(0);
  const [error, setError] = useState<unknown>(undefined);

  const frame = frames[selected];

  useEffect(() => {
    if (frame !== undefined) setDiffTo(frame.index);
  }, [frame]);

  useEffect(() => {
    setSelected(0);
    setState(undefined);
    setDiff(undefined);
  }, [offset]);

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Replay</CardTitle>
          <CardDescription>
            {replay.data === undefined
              ? 'Loading frames'
              : replay.data.total === 0
                ? '0 frames'
                : `${replay.data.total} frames · showing ${offset + 1}–${offset + frames.length}`}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {frames.length === 0 ? (
            <p className="text-sm text-muted-foreground">No frames yet.</p>
          ) : (
            <>
              <input
                type="range"
                aria-label="Replay frame"
                min={0}
                max={frames.length - 1}
                value={selected}
                onChange={(event) => setSelected(Number(event.target.value))}
                className="w-full"
              />
              {frame === undefined ? null : (
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <Badge variant="outline">index {frame.index}</Badge>
                  <Badge variant="outline">tick {frame.tick}</Badge>
                  <Badge variant="outline">day {frame.day}</Badge>
                  <Badge variant="outline">{frame.phase}</Badge>
                  <span className="font-mono text-xs text-muted-foreground">
                    {replayFrameHashLabel(frame)}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={frame === undefined}
                  onClick={() => {
                    if (frame === undefined) return;
                    setError(undefined);
                    void api
                      .getReplayState(runRef, frame.tick)
                      .then(setState)
                      .catch(setError);
                  }}
                >
                  Inspect frame
                </Button>
                <label className="text-xs text-muted-foreground">
                  From
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, (replay.data?.total ?? 1) - 1)}
                    className="ml-1 w-20 rounded border bg-background px-2 py-1 text-sm"
                    value={diffFrom}
                    onChange={(event) =>
                      setDiffFrom(Number(event.target.value))
                    }
                  />
                </label>
                <label className="text-xs text-muted-foreground">
                  To
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, (replay.data?.total ?? 1) - 1)}
                    className="ml-1 w-20 rounded border bg-background px-2 py-1 text-sm"
                    value={diffTo}
                    onChange={(event) => setDiffTo(Number(event.target.value))}
                  />
                </label>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={frame === undefined}
                  onClick={() => {
                    setError(undefined);
                    void api
                      .getReplayDiff(runRef, diffFrom, diffTo)
                      .then((response) => setDiff(response.diff))
                      .catch(setError);
                  }}
                >
                  Compute diff
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={offset === 0}
                  onClick={() => replayOffset.set(Math.max(0, offset - limit))}
                >
                  Previous page
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={replay.data?.hasMore !== true}
                  onClick={() => replayOffset.set(offset + limit)}
                >
                  Next page
                </Button>
              </div>
              <ErrorState error={error} />
            </>
          )}
        </CardContent>
      </Card>

      {state === undefined ? null : (
        <Card>
          <CardHeader>
            <CardTitle>Frame state</CardTitle>
            <CardDescription>
              tick {state.tick} · day {state.day} · {state.phase}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">cash {money(state.cashCents)}</Badge>
              <Badge variant="outline">debt {money(state.debtCents)}</Badge>
              <Badge variant="outline">NAV {money(state.navCents)}</Badge>
              <Badge variant="outline">{state.ledger.length} ledger rows</Badge>
              <Badge variant="outline">{state.events.length} events</Badge>
            </div>
            <details>
              <summary className="cursor-pointer text-muted-foreground">
                Observation
              </summary>
              <pre className="mt-2 max-h-96 overflow-auto rounded bg-muted p-3 text-xs">
                {JSON.stringify(state.observation, null, 2).slice(0, 20_000)}
              </pre>
            </details>
          </CardContent>
        </Card>
      )}

      {diff === undefined ? null : (
        <Card>
          <CardHeader>
            <CardTitle>Frame diff</CardTitle>
            <CardDescription>
              tick {diff.fromTick} → {diff.toTick}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2">Section</th>
                  <th>Changed</th>
                  <th>Summary</th>
                </tr>
              </thead>
              <tbody>
                {diff.sections.map((section) => (
                  <tr key={section.section} className="border-t">
                    <td className="py-2">{section.section}</td>
                    <td>
                      {section.changed ? (
                        <Badge variant="secondary">changed</Badge>
                      ) : (
                        <Badge variant="outline">same</Badge>
                      )}
                    </td>
                    <td className="text-muted-foreground">{section.summary}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function TimelinePanel({
  runRef,
  transcript,
}: {
  runRef: string;
  transcript: Resource<TranscriptView>;
}) {
  const timeline = useResource<TimelineView>(
    () => api.getTimeline(runRef),
    [runRef],
  );
  const [kind, setKind] = useState<'all' | 'day_log' | 'event'>('all');
  const entries = (timeline.data?.entries ?? []).filter(
    (entry) => kind === 'all' || entry.kind === kind,
  );
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: TIMELINE_ROW_HEIGHT,
    key: `${kind}:${entries.length}`,
  });
  const keepFocusedRowVisible = (event: FocusEvent<HTMLElement>): void => {
    const index = focusedRowIndex(event.target);
    if (index !== undefined) listRef.current?.scrollToRow({ index });
  };
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Timeline</CardTitle>
          <CardDescription>Chronological day logs and events.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <select
            className="rounded border bg-background px-2 py-1 text-sm"
            value={kind}
            onChange={(event) =>
              setKind(event.target.value as 'all' | 'day_log' | 'event')
            }
          >
            <option value="all">All entries</option>
            <option value="day_log">Day logs</option>
            <option value="event">Events</option>
          </select>
          <ErrorState error={timeline.error} />
          {timeline.loading ? (
            <p className="text-sm text-muted-foreground">Loading timeline…</p>
          ) : entries.length === 0 ? (
            <p className="text-sm text-muted-foreground">No entries.</p>
          ) : (
            <List
              tagName="ol"
              className="text-sm"
              rowCount={entries.length}
              rowHeight={rowHeight}
              rowComponent={TimelineRow}
              rowProps={{ entries }}
              rowKey={(index, data) => {
                const entry = data.entries[index];
                return entry === undefined
                  ? index
                  : `${entry.kind}-${entry.seq}`;
              }}
              defaultHeight={420}
              style={{ maxHeight: 420 }}
              overscanCount={4}
              listRef={listRef}
              onFocus={keepFocusedRowVisible}
            />
          )}
          {(timeline.data?.diagnostics ?? []).map((diagnostic) => (
            <p key={diagnostic} className="text-xs text-muted-foreground">
              {diagnostic}
            </p>
          ))}
        </CardContent>
      </Card>
      <DecisionTracePanel entries={transcript.data?.entries ?? []} />
    </div>
  );
}

function ReportPanel({ runRef }: { runRef: string }) {
  const report = useResource(() => api.getReport(runRef), [runRef]);
  const release = useResource(() => api.getRelease(runRef), [runRef]);
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Release</CardTitle>
          <CardDescription>
            V1-V13 publication gates beside the run artifacts they read.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ErrorState error={release.error} />
          {release.loading ? (
            <p className="text-muted-foreground">Loading release panel…</p>
          ) : release.data === undefined ? null : (
            <ReleasePanel
              release={release.data}
              catalog={report.data?.catalogProvenance}
            />
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Report</CardTitle>
          <CardDescription>Stored score and provenance.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <ErrorState error={report.error} />
          {report.loading ? (
            <p className="text-muted-foreground">Loading report…</p>
          ) : report.data === undefined ? null : (
            <EvidenceCard report={report.data} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function TranscriptPanel({
  transcript,
  offset,
  onOffset,
}: {
  transcript: Resource<TranscriptView>;
  offset: number;
  onOffset: (offset: number) => void;
}) {
  const limit = TRANSCRIPT_LIMIT;
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: TRANSCRIPT_ROW_HEIGHT,
    key: offset,
  });
  const keepFocusedRowVisible = (event: FocusEvent<HTMLElement>): void => {
    const index = focusedRowIndex(event.target);
    if (index !== undefined) listRef.current?.scrollToRow({ index });
  };
  return (
    <Card>
      <CardHeader>
        <CardTitle>Transcript</CardTitle>
        <CardDescription>
          Persisted provider turns and tool-call rounds.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <ErrorState error={transcript.error} />
        {transcript.loading ? (
          <p className="text-muted-foreground">Loading transcript…</p>
        ) : transcript.data === undefined ? null : (
          <>
            <p className="text-xs text-muted-foreground">
              {transcript.data.total} entries ·{' '}
              {transcript.data.providerTurnCount} provider turns stored
            </p>
            <List
              tagName="ul"
              rowCount={transcript.data.entries.length}
              rowHeight={rowHeight}
              rowComponent={TranscriptRow}
              rowProps={{ entries: transcript.data.entries }}
              rowKey={(index, data) => data.entries[index]?.seq ?? index}
              defaultHeight={420}
              style={{ maxHeight: 420 }}
              overscanCount={4}
              listRef={listRef}
              onFocus={keepFocusedRowVisible}
            />
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={offset === 0}
                onClick={() => onOffset(Math.max(0, offset - limit))}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={offset + limit >= transcript.data.total}
                onClick={() => onOffset(offset + limit)}
              >
                Next
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Verify tabs: Boundaries (what verification checked), Records (run-store
 * read view) and Money (ledger trial balance). A missing value is stated with
 * its reason; the client never reconstructs one.
 */
function RunIntegrityTabs({
  runRef,
  verify,
}: {
  runRef: string;
  verify: VerifyRunView;
}) {
  const integrity = useResource(() => api.getRunIntegrity(runRef), [runRef]);
  const data = integrity.data;
  const ledger = data?.ledger;
  const nonZeroAccounts =
    ledger?.trialBalance.filter((row) => row.balanceCents !== 0) ?? [];
  const zeroAccounts =
    (ledger?.trialBalance.length ?? 0) - nonZeroAccounts.length;
  const cashDifference =
    ledger === undefined
      ? undefined
      : ledger.cashOnHandCents - ledger.cashAccountCents;
  return (
    <Tabs defaultValue="boundaries" className="pt-2">
      <TabsList variant="line">
        <TabsTrigger value="boundaries">Boundaries</TabsTrigger>
        <TabsTrigger value="records">Records</TabsTrigger>
        <TabsTrigger value="money">Money</TabsTrigger>
      </TabsList>
      <TabsContent value="boundaries" className="space-y-2 pt-2">
        <ul className="space-y-1 text-xs">
          <li className="flex items-center gap-2">
            <span className="w-32 text-muted-foreground">Manifest</span>
            <Badge
              variant={verify.checks.manifest ? 'secondary' : 'destructive'}
            >
              {verify.checks.manifest ? 'verified' : 'failed'}
            </Badge>
            <span className="text-muted-foreground">manifest.json</span>
          </li>
          <li className="flex items-center gap-2">
            <span className="w-32 text-muted-foreground">Archive</span>
            <Badge
              variant={
                verify.checks.archive === null
                  ? 'outline'
                  : verify.checks.archive
                    ? 'secondary'
                    : 'destructive'
              }
            >
              {verify.checks.archive === null
                ? 'not present'
                : verify.checks.archive
                  ? 'verified'
                  : 'failed'}
            </Badge>
            <span className="text-muted-foreground">archive.json</span>
          </li>
          <li className="flex flex-wrap items-center gap-2">
            <span className="w-32 text-muted-foreground">State hash</span>
            <span className="font-mono text-[11px]">
              {verify.checks.stateHash ?? 'not published'}
            </span>
          </li>
        </ul>
        <div className="rounded border px-2 py-1.5 text-xs">
          {verify.stateInvariants === undefined ? (
            <p>
              State invariant verdict: not published (no snapshot to check).
            </p>
          ) : verify.stateInvariants.ok ? (
            <p>State invariants: pass at the latest snapshot.</p>
          ) : (
            <>
              <p className="font-medium text-destructive">
                State invariants: rejected at the latest snapshot.
              </p>
              <p className="break-all font-mono text-[11px]">
                {verify.stateInvariants.error ??
                  'no boundary message published'}
              </p>
            </>
          )}
          <p className="mt-1 text-muted-foreground">
            The engine throws on the first violation and does not publish
            per-boundary pass rows, so only the rejection is named here.
          </p>
        </div>
      </TabsContent>
      <TabsContent value="records" className="space-y-2 pt-2">
        <ErrorState error={integrity.error} />
        {integrity.loading ? (
          <p className="text-sm text-muted-foreground">Loading run store…</p>
        ) : data === undefined ? null : (
          <>
            <div className="flex flex-wrap gap-1">
              <Badge
                variant={
                  data.schemaVersion === data.latestSchemaVersion
                    ? 'secondary'
                    : 'destructive'
                }
              >
                schema {data.schemaVersion} / {data.latestSchemaVersion}
              </Badge>
              <Badge
                variant={
                  data.catalogBinding.matches ? 'secondary' : 'destructive'
                }
              >
                catalog {data.catalogBinding.matches ? 'bound' : 'mismatch'}
              </Badge>
              <Badge variant="outline">{data.commitTotal} commits</Badge>
            </div>
            {data.schemaVersion === data.latestSchemaVersion ? null : (
              <p className="text-xs text-destructive">
                This save is schema {data.schemaVersion}; this build writes{' '}
                {data.latestSchemaVersion}. A save from a newer schema is
                refused rather than read with guessed fields.
              </p>
            )}
            <Row
              label="Save cursor"
              value={[
                data.saveCursor.dayLogAvailable === false
                  ? 'day log: nothing committed yet'
                  : `day log ${data.saveCursor.dayLogId}`,
                data.saveCursor.snapshotAvailable === false
                  ? 'snapshot: nothing committed yet'
                  : `snapshot ${data.saveCursor.snapshotId}`,
                data.saveCursor.transcriptAvailable === false
                  ? 'transcript: nothing committed yet'
                  : `transcript ${data.saveCursor.transcriptId}`,
              ].join(' · ')}
            />
            <Row
              label="Run catalog"
              value={data.catalogBinding.runCatalogHash}
              mono
            />
            <Row
              label="Current catalog"
              value={data.catalogBinding.currentCatalogHash}
              mono
            />
            {data.note === undefined ? null : (
              <p className="text-xs text-muted-foreground">{data.note}</p>
            )}
            <div className="max-h-64 overflow-auto">
              <table className="w-full text-xs tabular-nums">
                <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                  Committed snapshots, newest first
                </caption>
                <thead>
                  <tr className="border-b text-left text-muted-foreground">
                    <th scope="col" className="py-1 font-medium">
                      Seq
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Tick
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      Clock
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      State hash
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.commitRows.map((row) => (
                    <tr key={row.seq} className="border-t border-border/50">
                      <td className="py-1">{row.seq}</td>
                      <td className="py-1">{row.tick}</td>
                      <td className="py-1">
                        y{row.yearIndex} d{row.day} {row.phase}
                      </td>
                      <td className="py-1 font-mono">
                        {row.stateHash.slice(0, 12)}…
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </TabsContent>
      <TabsContent value="money" className="space-y-2 pt-2">
        {ledger === undefined ? (
          <p className="text-sm text-muted-foreground">
            Not published: no ledger snapshot was found for this run.
          </p>
        ) : (
          <>
            <div className="flex flex-wrap gap-1">
              <Badge variant={ledger.balanced ? 'secondary' : 'destructive'}>
                {ledger.balanced ? 'ledger balanced' : 'ledger unbalanced'}
              </Badge>
              <Badge variant="outline">{ledger.postingCount} postings</Badge>
              <Badge variant={ledger.closed ? 'outline' : 'secondary'}>
                {ledger.closed
                  ? `closed${ledger.closedAtTick === undefined ? '' : ` at tick ${ledger.closedAtTick}`}`
                  : 'open period'}
              </Badge>
            </div>
            <div className="rounded border px-2 py-1 text-xs">
              <p className="flex flex-wrap items-baseline gap-2">
                <span className="text-muted-foreground">Cash on hand</span>
                <span className="tabular-nums">
                  {money(ledger.cashOnHandCents)}
                </span>
                <span className="text-muted-foreground">
                  ledger cash account
                </span>
                <span className="tabular-nums">
                  {money(ledger.cashAccountCents)}
                </span>
                <Badge
                  variant={cashDifference === 0 ? 'secondary' : 'destructive'}
                >
                  {cashDifference === 0
                    ? 'reconciled'
                    : `difference ${money(cashDifference ?? 0)}`}
                </Badge>
              </p>
              {cashDifference === 0 ? null : (
                <p className="mt-1 text-muted-foreground">
                  A difference means cash on hand and the ledger cash account
                  disagree; it is shown, never adjusted.
                </p>
              )}
            </div>
            <table className="w-full text-xs tabular-nums">
              <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                Trial balance, non-zero accounts ({nonZeroAccounts.length} of{' '}
                {ledger.trialBalance.length}; {zeroAccounts} zero)
              </caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-1 font-medium">
                    Account
                  </th>
                  <th scope="col" className="py-1 font-medium">
                    Type
                  </th>
                  <th scope="col" className="py-1 text-right font-medium">
                    Balance
                  </th>
                </tr>
              </thead>
              <tbody>
                {nonZeroAccounts.map((row) => (
                  <tr key={row.accountId} className="border-t border-border/50">
                    <th
                      scope="row"
                      className="py-1 text-left font-mono font-normal"
                    >
                      {row.accountId}
                    </th>
                    <td className="py-1">{row.type}</td>
                    <td className="py-1 text-right">
                      {money(row.balanceCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
      </TabsContent>
    </Tabs>
  );
}

function Row({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className={`${mono ? 'font-mono ' : ''}break-all text-right`}>
        {value}
      </span>
    </div>
  );
}
