import { useEffect, useState } from 'react';
import { ApiClientError, api } from '@/api/client';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useResource } from '@/hooks/use-resource';
import { useStore } from '@/hooks/use-store';
import { money, shortTime, titleCase } from '@/lib/format';
import type { RunTab } from '@/lib/route-query';

function ErrorText({ error }: { error: unknown }) {
  if (error === undefined) return null;
  if (error instanceof ApiClientError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {error.message} ({error.code}, {error.requestId})
      </p>
    );
  }
  return (
    <p role="alert" className="text-sm text-destructive">
      {error instanceof Error ? error.message : String(error)}
    </p>
  );
}

const TABS: readonly RunTab[] = [
  'summary',
  'replay',
  'timeline',
  'report',
  'transcript',
];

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
          <ErrorText error={detail.error} />
        )
      ) : tab === 'summary' ? (
        <SummaryPanel detail={detail.data} runRef={runRef} />
      ) : tab === 'replay' ? (
        <ReplayPanel runRef={runRef} />
      ) : tab === 'timeline' ? (
        <TimelinePanel runRef={runRef} />
      ) : tab === 'report' ? (
        <ReportPanel runRef={runRef} />
      ) : (
        <TranscriptPanel runRef={runRef} />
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
          <Row label="Outcome" value={detail.item.outcome ?? '—'} />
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
          <ErrorText error={verifyError} />
          {verify === undefined ? null : (
            <div className="text-sm">
              <Badge variant={verify.ok ? 'secondary' : 'destructive'}>
                {verify.ok ? 'verified' : 'verification failed'}
              </Badge>
              <ul className="mt-2 space-y-1 text-muted-foreground">
                <li>manifest: {String(verify.checks.manifest)}</li>
                <li>archive: {String(verify.checks.archive)}</li>
                <li className="font-mono text-xs">
                  state: {verify.checks.stateHash ?? '—'}
                </li>
              </ul>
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
                    {frame.stateHash}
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
              <ErrorText error={error} />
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

function TimelinePanel({ runRef }: { runRef: string }) {
  const timeline = useResource<TimelineView>(
    () => api.getTimeline(runRef),
    [runRef],
  );
  const [kind, setKind] = useState<'all' | 'day_log' | 'event'>('all');
  const entries = (timeline.data?.entries ?? []).filter(
    (entry) => kind === 'all' || entry.kind === kind,
  );
  return (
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
        <ErrorText error={timeline.error} />
        {timeline.loading ? (
          <p className="text-sm text-muted-foreground">Loading timeline…</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">No entries.</p>
        ) : (
          <ol className="space-y-2 text-sm">
            {entries.map((entry) => (
              <li
                key={`${entry.kind}-${entry.seq}`}
                className="flex gap-3 border-b pb-2 last:border-b-0"
              >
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
            ))}
          </ol>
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

function ReportPanel({ runRef }: { runRef: string }) {
  const report = useResource(() => api.getReport(runRef), [runRef]);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Report</CardTitle>
        <CardDescription>Stored score and provenance.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <ErrorText error={report.error} />
        {report.loading ? (
          <p className="text-muted-foreground">Loading report…</p>
        ) : report.data === undefined ? null : (
          <>
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline">{report.data.item.runId}</Badge>
              <Badge variant="secondary">
                {report.data.score?.outcome ?? 'no score'}
              </Badge>
              <Badge variant="outline">
                {money(report.data.score?.profitCents)}
              </Badge>
            </div>
            {report.data.provenance === undefined ? null : (
              <dl className="grid gap-x-4 gap-y-1 md:grid-cols-2">
                {Object.entries(report.data.provenance).map(([key, value]) => (
                  <div key={key} className="contents">
                    <dt className="text-muted-foreground">{titleCase(key)}</dt>
                    <dd className="break-all font-mono text-xs">
                      {String(value)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                const blob = new Blob([JSON.stringify(report.data, null, 2)], {
                  type: 'application/json',
                });
                const url = URL.createObjectURL(blob);
                const anchor = document.createElement('a');
                anchor.href = url;
                anchor.download = `run-report-${runRef.slice(0, 12)}.json`;
                anchor.click();
                URL.revokeObjectURL(url);
              }}
            >
              Download JSON
            </Button>
          </>
        )}
      </CardContent>
    </Card>
  );
}

function TranscriptPanel({ runRef }: { runRef: string }) {
  const [offset, setOffset] = useState(0);
  const limit = 50;
  const transcript = useResource<TranscriptView>(
    () => api.getTranscript(runRef, { offset, limit }),
    [runRef, offset],
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Transcript</CardTitle>
        <CardDescription>
          Persisted provider turns and tool-call rounds.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <ErrorText error={transcript.error} />
        {transcript.loading ? (
          <p className="text-muted-foreground">Loading transcript…</p>
        ) : transcript.data === undefined ? null : (
          <>
            <p className="text-xs text-muted-foreground">
              {transcript.data.total} entries ·{' '}
              {transcript.data.providerTurnCount} provider turns stored
            </p>
            <ul className="space-y-2">
              {transcript.data.entries.map((entry) => (
                <li key={entry.seq} className="border-b pb-2 last:border-b-0">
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
              ))}
            </ul>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={offset === 0}
                onClick={() => setOffset(Math.max(0, offset - limit))}
              >
                Previous
              </Button>
              <Button
                size="sm"
                variant="outline"
                disabled={offset + limit >= transcript.data.total}
                onClick={() => setOffset(offset + limit)}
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
