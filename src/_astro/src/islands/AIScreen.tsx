import { useEffect, useRef, useState } from 'react';
import { api } from '@/api/client';
import { $jobs, $runs } from '@/api/queries';
import type {
  JobEvent,
  JobProgressView,
  JobRequest,
  JobView,
  LogLine,
} from '@/api/types.ts';
import { withErrorBoundary } from '@/components/common/error-boundary';
import { ModeBadge } from '@/components/common/game-ui';
import { ErrorState } from '@/components/common/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { useEventStream } from '@/hooks/use-event-stream';
import { useStore } from '@/hooks/use-store';
import { money, shortTime } from '@/lib/format';
import { parseJobsQuery, serializeJobsQuery } from '@/lib/route-query';

function StatusBadge({ status }: { status: string }) {
  const variant =
    status === 'failed'
      ? 'destructive'
      : status === 'running'
        ? 'secondary'
        : 'outline';
  return (
    <span className="inline-flex items-center gap-1.5">
      <Badge variant={variant}>{status}</Badge>
      {status === 'running' ? (
        <span
          className="fb-pulse-dot h-2 w-2 rounded-full bg-primary"
          aria-hidden="true"
        />
      ) : null}
    </span>
  );
}

interface TimelineEntry {
  readonly id: number;
  readonly at: string;
  readonly text: string;
  readonly tone: 'info' | 'ok' | 'error';
}

function describeProgress(progress: JobProgressView): string {
  const parts: string[] = [];
  if (progress.attemptsDone !== undefined) {
    parts.push(
      `attempts ${progress.attemptsDone}/${progress.attemptsTotal ?? '?'}`,
    );
  }
  if (progress.currentDay !== undefined)
    parts.push(`day ${progress.currentDay}`);
  if (progress.currentPhase !== undefined) parts.push(progress.currentPhase);
  return parts.join(' · ') || 'update';
}

function AIScreenInner() {
  const jobs = useStore($jobs);
  const runs = useStore($runs);
  const [selectedJobId, setSelectedJobId] = useState<string | undefined>();
  const [job, setJob] = useState<JobView | undefined>();
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [progress, setProgress] = useState<JobProgressView | undefined>();
  const [error, setError] = useState<unknown>(undefined);
  const [follow, setFollow] = useState(true);
  const logRef = useRef<HTMLPreElement>(null);

  const [kind, setKind] = useState<'run' | 'season'>('season');
  const [driver, setDriver] = useState<
    'noop_loop' | 'scripted_farm_year' | 'ai'
  >('ai');
  const [provider, setProvider] = useState('mock');
  const [models, setModels] = useState('mock-model');
  const [model, setModel] = useState('');
  const [seed, setSeed] = useState('1');
  const [years, setYears] = useState('1');
  const [runCount, setRunCount] = useState('1');
  const [days, setDays] = useState('5');
  const [seasonId, setSeasonId] = useState('');
  const [seeds, setSeeds] = useState('');
  const [maxParallel, setMaxParallel] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [resume, setResume] = useState(false);
  const [observability, setObservability] = useState('');
  const [perturbation, setPerturbation] = useState('');
  const [logStream, setLogStream] = useState<'all' | 'stdout' | 'stderr'>(
    'all',
  );
  const [outputView, setOutputView] = useState<'log' | 'timeline'>('log');
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const timelineSeq = useRef(0);
  const pushTimeline = (entry: Omit<TimelineEntry, 'id'>): void => {
    timelineSeq.current += 1;
    const id = timelineSeq.current;
    setTimeline((current) => [...current.slice(-199), { ...entry, id }]);
  };
  const [startError, setStartError] = useState<unknown>(undefined);

  useEffect(() => {
    const query = parseJobsQuery(window.location.search);
    if (query.job !== undefined) setSelectedJobId(query.job);
  }, []);

  const selectJob = (jobId: string): void => {
    setSelectedJobId(jobId);
    window.history.pushState(
      null,
      '',
      `/ai?${serializeJobsQuery({ job: jobId })}`,
    );
  };

  useEffect(() => {
    const items = jobs.data?.jobs ?? [];
    if (selectedJobId !== undefined) return;
    const next = items.find((entry) => entry.status === 'running') ?? items[0];
    if (next !== undefined) setSelectedJobId(next.jobId);
  }, [jobs.data, selectedJobId]);

  useEffect(() => {
    if (selectedJobId === undefined) {
      setJob(undefined);
      setLogs([]);
      setProgress(undefined);
      return;
    }
    let live = true;
    setLogs([]);
    setProgress(undefined);
    setTimeline([]);
    timelineSeq.current = 0;
    api
      .getJob(selectedJobId)
      .then((detail) => {
        if (!live) return;
        setJob(detail.job);
        setLogs(detail.logs);
        setProgress(detail.job.progress);
      })
      .catch((cause: unknown) => {
        if (live) setError(cause);
      });
    return () => {
      live = false;
    };
  }, [selectedJobId]);

  useEventStream({
    url:
      selectedJobId === undefined
        ? undefined
        : `/api/jobs/${encodeURIComponent(selectedJobId)}/events`,
    events: ['job_started', 'log', 'progress', 'job_finished'],
    onEvent: (_event, data) => {
      const entry = data as JobEvent;
      switch (entry.kind) {
        case 'job_started':
          pushTimeline({ at: entry.at, text: 'Job started', tone: 'info' });
          break;
        case 'log':
          setLogs((current) => [
            ...current,
            {
              seq: current.length,
              stream: entry.stream,
              line: entry.line,
              at: entry.at,
            },
          ]);
          if (
            /(error|fail|complete|start|attempt|season|phase|cancel|day)/i.test(
              entry.line,
            )
          ) {
            pushTimeline({
              at: entry.at,
              text: `${entry.stream}: ${entry.line.slice(0, 180)}`,
              tone: /error|fail/i.test(entry.line) ? 'error' : 'info',
            });
          }
          break;
        case 'progress':
          setProgress(entry.progress);
          pushTimeline({
            at: entry.at,
            text: `Progress: ${describeProgress(entry.progress)}`,
            tone: 'info',
          });
          break;
        case 'job_finished':
          setJob((current) =>
            current === undefined
              ? current
              : { ...current, status: entry.status },
          );
          pushTimeline({
            at: entry.at,
            text: `Job ${entry.status}${
              entry.exitCode === undefined ? '' : ` (exit ${entry.exitCode})`
            }`,
            tone: entry.status === 'completed' ? 'ok' : 'error',
          });
          $jobs.revalidate();
          $runs.revalidate();
          break;
        default:
          break;
      }
    },
  });

  useEffect(() => {
    if (follow) {
      logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
    }
  }, [logs, follow]);

  const start = (): void => {
    setStartError(undefined);
    let body: JobRequest;
    if (kind === 'run') {
      if (driver === 'ai' && model.trim() === '') {
        setStartError(new Error('The ai driver requires a model'));
        return;
      }
      body = {
        kind: 'run',
        driver,
        ...(seed.trim() === '' ? {} : { seed: seed.trim() }),
        ...(years.trim() === '' ? {} : { years: Number(years) }),
        ...(driver === 'ai' ? { provider, model: model.trim() } : {}),
        ...(observability === ''
          ? {}
          : {
              observability: observability as
                | 'full'
                | 'noisy'
                | 'delayed'
                | 'missing',
            }),
        ...(perturbation === ''
          ? {}
          : {
              perturbation: perturbation as
                | 'baseline'
                | 'reworded'
                | 'renamed'
                | 'reordered'
                | 'units',
            }),
      };
    } else {
      const modelList = models
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);
      if (modelList.length === 0) {
        setStartError(new Error('At least one model is required'));
        return;
      }
      const seedList = seeds
        .split(',')
        .map((entry) => entry.trim())
        .filter((entry) => entry.length > 0);
      body = {
        kind: 'season',
        provider: provider as
          | 'mock'
          | 'scripted'
          | 'openrouter'
          | 'opencode'
          | 'ollama',
        models: modelList,
        ...(seasonId.trim() === '' ? {} : { seasonId: seasonId.trim() }),
        ...(runCount.trim() === '' ? {} : { runs: Number(runCount) }),
        ...(days.trim() === '' ? {} : { days: Number(days) }),
        ...(seedList.length === 0 ? {} : { seeds: seedList }),
        ...(maxParallel.trim() === ''
          ? {}
          : { maxParallel: Number(maxParallel) }),
        ...(difficulty === ''
          ? {}
          : {
              difficulty: difficulty as 'standard' | 'hard' | 'stress',
            }),
        ...(resume ? { resume: true } : {}),
        ...(observability === ''
          ? {}
          : {
              observability: observability as
                | 'full'
                | 'noisy'
                | 'delayed'
                | 'missing',
            }),
        ...(perturbation === ''
          ? {}
          : {
              perturbation: perturbation as
                | 'baseline'
                | 'reworded'
                | 'renamed'
                | 'reordered'
                | 'units',
            }),
      };
    }
    void api
      .startJob(body)
      .then((response) => {
        $jobs.revalidate();
        selectJob(response.job.jobId);
      })
      .catch(setStartError);
  };

  const cancel = (): void => {
    if (selectedJobId === undefined) return;
    void api
      .cancelJob(selectedJobId)
      .then(() => $jobs.revalidate())
      .catch(setError);
  };

  const jobItems = jobs.data?.jobs ?? [];
  const running = jobItems.filter((entry) => entry.status === 'running').length;
  const queued = jobItems.filter((entry) => entry.status === 'queued').length;
  const aiRuns = (runs.data?.items ?? [])
    .filter((entry) => entry.provider !== 'human')
    .slice(0, 12);
  const visibleLogs = logs.filter(
    (log) => logStream === 'all' || log.stream === logStream,
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-muted-foreground">
            AI control
          </p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Mission control
          </h1>
          <p className="text-sm text-muted-foreground">
            Configure a model, run it, and watch its decisions stream in.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <ModeBadge mode="ai" />
          <Badge variant="outline">autonomous</Badge>
          <Badge variant="secondary">{running} running</Badge>
          <Badge variant="outline">{queued} queued</Badge>
          <Badge variant="outline">{aiRuns.length} recent AI runs</Badge>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)_minmax(0,320px)]">
        <Card className="self-start">
          <CardHeader>
            <CardTitle>Configure</CardTitle>
            <CardDescription>
              argv is built server-side from validated fields.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <span className="mb-1 block text-xs text-muted-foreground">
                Presets
              </span>
              <div className="flex flex-wrap gap-1">
                {[
                  {
                    id: 'smoke',
                    label: 'Quick smoke',
                    apply: () => {
                      setKind('season');
                      setProvider('mock');
                      setModels('mock-model');
                      setYears('1');
                      setRunCount('1');
                      setDays('5');
                    },
                  },
                  {
                    id: 'season',
                    label: 'Season · mock',
                    apply: () => {
                      setKind('season');
                      setProvider('mock');
                      setModels('mock-model');
                      setRunCount('1');
                      setDays('');
                    },
                  },
                  {
                    id: 'full',
                    label: 'Full year',
                    apply: () => {
                      setKind('season');
                      setRunCount('1');
                      setDays('365');
                    },
                  },
                  {
                    id: 'sweep',
                    label: 'Multi-seed sweep',
                    apply: () => {
                      setKind('season');
                      setSeeds('1,2,3');
                      setDays('');
                    },
                  },
                ].map((preset) => (
                  <Button
                    key={preset.id}
                    size="sm"
                    variant="outline"
                    onClick={preset.apply}
                  >
                    {preset.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex gap-1">
              {(['season', 'run'] as const).map((entry) => (
                <button
                  key={entry}
                  type="button"
                  onClick={() => setKind(entry)}
                  className={`flex-1 rounded border px-2 py-1 text-sm capitalize ${
                    kind === entry
                      ? 'bg-foreground text-background'
                      : 'hover:bg-muted'
                  }`}
                >
                  {entry}
                </button>
              ))}
            </div>

            {kind === 'run' ? (
              <>
                <label className="block text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Driver
                  </span>
                  <select
                    className="w-full rounded border bg-background px-2 py-1"
                    value={driver}
                    onChange={(event) =>
                      setDriver(
                        event.target.value as
                          | 'noop_loop'
                          | 'scripted_farm_year'
                          | 'ai',
                      )
                    }
                  >
                    <option value="ai">ai</option>
                    <option value="scripted_farm_year">
                      scripted_farm_year
                    </option>
                    <option value="noop_loop">noop_loop</option>
                  </select>
                </label>
                {driver === 'ai' ? (
                  <>
                    <label className="block text-sm">
                      <span className="mb-1 block text-muted-foreground">
                        Provider
                      </span>
                      <select
                        className="w-full rounded border bg-background px-2 py-1"
                        value={provider}
                        onChange={(event) => setProvider(event.target.value)}
                      >
                        <option value="mock">mock</option>
                        <option value="scripted">scripted</option>
                        <option value="openrouter">openrouter</option>
                        <option value="opencode">opencode</option>
                        <option value="ollama">ollama</option>
                      </select>
                    </label>
                    {provider === 'opencode' ? (
                      <p className="text-xs text-muted-foreground">
                        Use plain model ids from farmbench models --provider
                        opencode (not provider/model).
                      </p>
                    ) : null}
                    <div className="block text-sm">
                      <span className="mb-1 block text-muted-foreground">
                        Model
                      </span>
                      <Input
                        aria-label="Model"
                        value={model}
                        onChange={(event) => setModel(event.target.value)}
                      />
                    </div>
                  </>
                ) : null}
                <div className="block text-sm">
                  <span className="mb-1 block text-muted-foreground">Seed</span>
                  <Input
                    aria-label="Seed"
                    value={seed}
                    onChange={(event) => setSeed(event.target.value)}
                  />
                </div>
                <div className="block text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Years
                  </span>
                  <Input
                    aria-label="Years"
                    value={years}
                    onChange={(event) => setYears(event.target.value)}
                  />
                </div>
              </>
            ) : (
              <>
                <label className="block text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Provider
                  </span>
                  <select
                    className="w-full rounded border bg-background px-2 py-1"
                    value={provider}
                    onChange={(event) => setProvider(event.target.value)}
                  >
                    <option value="mock">mock</option>
                    <option value="scripted">scripted</option>
                    <option value="openrouter">openrouter</option>
                    <option value="opencode">opencode</option>
                    <option value="ollama">ollama</option>
                  </select>
                </label>
                {provider === 'opencode' ? (
                  <p className="text-xs text-muted-foreground">
                    Use plain model ids from farmbench models --provider
                    opencode (not provider/model).
                  </p>
                ) : null}
                <div className="block text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Models (comma separated)
                  </span>
                  <Input
                    aria-label="Models"
                    value={models}
                    onChange={(event) => setModels(event.target.value)}
                  />
                </div>
                <div className="block text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Season id (optional)
                  </span>
                  <Input
                    aria-label="Season id"
                    value={seasonId}
                    onChange={(event) => setSeasonId(event.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="block text-sm">
                    <span className="mb-1 block text-muted-foreground">
                      Runs
                    </span>
                    <Input
                      aria-label="Runs"
                      value={runCount}
                      onChange={(event) => setRunCount(event.target.value)}
                    />
                  </div>
                  <div className="block text-sm">
                    <span className="mb-1 block text-muted-foreground">
                      Days
                    </span>
                    <Input
                      aria-label="Days"
                      value={days}
                      onChange={(event) => setDays(event.target.value)}
                    />
                  </div>
                </div>
              </>
            )}

            <details className="rounded border p-2">
              <summary className="cursor-pointer text-sm text-muted-foreground">
                Advanced
              </summary>
              <div className="mt-2 space-y-2">
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Observability
                  </span>
                  <select
                    aria-label="Observability"
                    className="w-full rounded border bg-background px-2 py-1"
                    value={observability}
                    onChange={(event) => setObservability(event.target.value)}
                  >
                    <option value="">default</option>
                    {['full', 'noisy', 'delayed', 'missing'].map((entry) => (
                      <option key={entry} value={entry}>
                        {entry}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Perturbation
                  </span>
                  <select
                    aria-label="Perturbation"
                    className="w-full rounded border bg-background px-2 py-1"
                    value={perturbation}
                    onChange={(event) => setPerturbation(event.target.value)}
                  >
                    <option value="">default</option>
                    {[
                      'baseline',
                      'reworded',
                      'renamed',
                      'reordered',
                      'units',
                    ].map((entry) => (
                      <option key={entry} value={entry}>
                        {entry}
                      </option>
                    ))}
                  </select>
                </div>
                {kind === 'season' ? (
                  <>
                    <div className="text-sm">
                      <span className="mb-1 block text-muted-foreground">
                        Seeds (comma separated)
                      </span>
                      <Input
                        aria-label="Seeds"
                        value={seeds}
                        onChange={(event) => setSeeds(event.target.value)}
                      />
                    </div>
                    <div className="text-sm">
                      <span className="mb-1 block text-muted-foreground">
                        Max parallel
                      </span>
                      <Input
                        aria-label="Max parallel"
                        value={maxParallel}
                        onChange={(event) => setMaxParallel(event.target.value)}
                      />
                    </div>
                    <div className="text-sm">
                      <span className="mb-1 block text-muted-foreground">
                        Difficulty
                      </span>
                      <select
                        aria-label="Difficulty"
                        className="w-full rounded border bg-background px-2 py-1"
                        value={difficulty}
                        onChange={(event) => setDifficulty(event.target.value)}
                      >
                        <option value="">default</option>
                        <option value="standard">standard</option>
                        <option value="hard">hard</option>
                        <option value="stress">stress</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={resume}
                        onChange={(event) => setResume(event.target.checked)}
                      />
                      Resume an existing season
                    </label>
                  </>
                ) : null}
              </div>
            </details>

            <Button className="w-full" onClick={start}>
              Launch job
            </Button>
            <ErrorState error={startError} />
          </CardContent>
        </Card>

        <Card className="self-start">
          <CardHeader className="flex flex-row items-start justify-between gap-3">
            <div>
              <CardTitle>Live output</CardTitle>
              <CardDescription>
                {job === undefined
                  ? 'No job selected.'
                  : `${job.kind} · ${job.argvSummary}`}
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {job === undefined ? null : <StatusBadge status={job.status} />}
              <Button
                size="sm"
                variant="destructive"
                disabled={
                  selectedJobId === undefined || job?.status !== 'running'
                }
                onClick={cancel}
              >
                Cancel
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {progress === undefined ? null : (
              <div className="flex flex-wrap gap-2 text-sm">
                {progress.attemptsDone === undefined ? null : (
                  <Badge variant="outline">
                    attempts {progress.attemptsDone}/
                    {progress.attemptsTotal ?? '?'}
                  </Badge>
                )}
                {progress.currentDay === undefined ? null : (
                  <Badge variant="outline">
                    day {progress.currentDay} {progress.currentPhase ?? ''}
                  </Badge>
                )}
                {progress.currentPhase === undefined ? null : (
                  <Badge variant="secondary">{progress.currentPhase}</Badge>
                )}
              </div>
            )}
            <div className="flex items-center gap-2">
              <select
                aria-label="Output view"
                className="rounded border bg-background px-2 py-1 text-sm"
                value={outputView}
                onChange={(event) =>
                  setOutputView(event.target.value as 'log' | 'timeline')
                }
              >
                <option value="log">Log</option>
                <option value="timeline">Timeline</option>
              </select>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={follow}
                  onChange={(event) => setFollow(event.target.checked)}
                />
                Auto-scroll
              </label>
              <select
                aria-label="Log stream"
                className="rounded border bg-background px-2 py-1 text-sm"
                value={logStream}
                onChange={(event) =>
                  setLogStream(
                    event.target.value as 'all' | 'stdout' | 'stderr',
                  )
                }
              >
                <option value="all">All streams</option>
                <option value="stdout">stdout</option>
                <option value="stderr">stderr</option>
              </select>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  const text = visibleLogs
                    .map(
                      (log) =>
                        `${log.stream === 'stderr' ? '! ' : '  '}${log.line}`,
                    )
                    .join('\n');
                  void navigator.clipboard?.writeText(text);
                }}
              >
                Copy
              </Button>
              <Button size="sm" variant="outline" onClick={() => setLogs([])}>
                Clear view
              </Button>
            </div>
            {outputView === 'log' ? (
              <pre
                ref={logRef}
                role="log"
                aria-label="AI job output"
                className="max-h-[480px] min-h-48 overflow-auto rounded bg-muted p-3 text-xs"
              >
                {visibleLogs.length === 0
                  ? 'Waiting for output…'
                  : visibleLogs
                      .map(
                        (log) =>
                          `${log.stream === 'stderr' ? '! ' : '  '}${log.line}`,
                      )
                      .join('\n')}
              </pre>
            ) : (
              <ol
                aria-label="AI job timeline"
                className="max-h-[480px] min-h-48 space-y-1 overflow-auto rounded bg-muted p-3 text-xs"
              >
                {timeline.length === 0 ? (
                  <li className="text-muted-foreground">Waiting for events…</li>
                ) : (
                  timeline.map((entry) => (
                    <li key={entry.id} className="flex gap-2">
                      <span className="w-16 shrink-0 text-muted-foreground">
                        {new Date(entry.at).toLocaleTimeString()}
                      </span>
                      <span
                        className={
                          entry.tone === 'error'
                            ? 'text-destructive'
                            : entry.tone === 'ok'
                              ? 'text-success'
                              : ''
                        }
                      >
                        {entry.text}
                      </span>
                    </li>
                  ))
                )}
              </ol>
            )}
            <ErrorState error={error} />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Strategy brief</CardTitle>
              <CardDescription>
                What this configuration will do.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 text-xs">
              <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5">
                <dt className="text-muted-foreground">Mode</dt>
                <dd className="text-right">AI-controlled</dd>
                <dt className="text-muted-foreground">Kind</dt>
                <dd className="text-right">{kind}</dd>
                {kind === 'season' ? (
                  <>
                    <dt className="text-muted-foreground">Provider</dt>
                    <dd className="text-right">{provider}</dd>
                    <dt className="text-muted-foreground">Models</dt>
                    <dd className="truncate text-right">{models || 'none'}</dd>
                    <dt className="text-muted-foreground">Horizon</dt>
                    <dd className="text-right">
                      {days === '' ? 'season default' : `${days} days`}
                    </dd>
                    <dt className="text-muted-foreground">Seeds</dt>
                    <dd className="text-right">{seeds || 'default'}</dd>
                  </>
                ) : (
                  <>
                    <dt className="text-muted-foreground">Driver</dt>
                    <dd className="text-right">{driver}</dd>
                    <dt className="text-muted-foreground">Model</dt>
                    <dd className="text-right">{model || 'unset'}</dd>
                    <dt className="text-muted-foreground">Horizon</dt>
                    <dd className="text-right">{years} years</dd>
                  </>
                )}
              </dl>
              <ul className="space-y-0.5 text-muted-foreground">
                <li>
                  AI runs are labelled and scored on the AI leaderboard; human
                  sessions are kept separate.
                </li>
                <li>
                  Watch the decision timeline for tool errors and empty rounds.
                </li>
                <li>Compare this run against a human session in Compare.</li>
              </ul>
              <div className="flex flex-wrap gap-1">
                <a
                  className="rounded border px-2 py-1 hover:bg-muted"
                  href="/runs"
                >
                  Runs
                </a>
                <a
                  className="rounded border px-2 py-1 hover:bg-muted"
                  href="/compare"
                >
                  Compare
                </a>
                {aiRuns[0] === undefined ? null : (
                  <a
                    className="rounded border px-2 py-1 hover:bg-muted"
                    href={`/runs?run=${encodeURIComponent(aiRuns[0].runRef)}&tab=transcript`}
                  >
                    Latest transcript
                  </a>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Jobs</CardTitle>
              <CardDescription>
                Click to attach the output view.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {jobItems.length === 0 ? (
                <p className="text-sm text-muted-foreground">No jobs yet.</p>
              ) : (
                <ul className="space-y-1">
                  {jobItems.slice(0, 10).map((entry) => (
                    <li key={entry.jobId}>
                      <button
                        type="button"
                        onClick={() => selectJob(entry.jobId)}
                        className={`flex w-full flex-wrap items-center gap-2 rounded border px-2 py-1.5 text-left text-xs ${
                          selectedJobId === entry.jobId
                            ? 'bg-muted'
                            : 'hover:bg-muted/50'
                        }`}
                      >
                        <StatusBadge status={entry.status} />
                        <span className="font-mono">
                          {entry.jobId.slice(0, 8)}
                        </span>
                        <span className="text-muted-foreground">
                          {entry.kind}
                        </span>
                        <span className="ml-auto text-muted-foreground">
                          {shortTime(entry.startedAt ?? entry.createdAt)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent decisions</CardTitle>
              <CardDescription>
                Open a run's transcript to inspect each tool call.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {aiRuns.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  {runs.loading ? 'Loading runs…' : 'No AI runs yet.'}
                </p>
              ) : (
                <ul className="space-y-1">
                  {aiRuns.map((entry) => (
                    <li key={entry.runRef}>
                      <a
                        href={`/runs?run=${encodeURIComponent(entry.runRef)}&tab=transcript`}
                        className="block rounded border px-2 py-1.5 text-xs hover:bg-muted/50"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge variant="outline">
                            {entry.outcome ?? 'running'}
                          </Badge>
                          <span className="font-mono">{entry.modelKey}</span>
                          <span className="ml-auto tabular-nums">
                            {money(entry.navCents)}
                          </span>
                        </div>
                        <div className="mt-0.5 truncate text-muted-foreground">
                          {entry.runId}
                        </div>
                      </a>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export const AIScreen = withErrorBoundary(AIScreenInner, 'AI cockpit');
