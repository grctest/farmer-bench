import {
  JOB_DAYS_MAX,
  JOB_RUNS_MAX,
  type SessionSpanDays,
} from '@bench/providers/job-limits.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { match } from 'ts-pattern';
import { api } from '@/api/client';
import { $catalog, $config, $jobs, $runs } from '@/api/queries';
import type {
  JobEvent,
  JobProgressView,
  JobRequest,
  JobView,
  LogLine,
  ProviderId,
} from '@/api/types.ts';
import { JobList, RecentRuns } from '@/components/ai/job-list';
import { LiveOutput, type TimelineEntry } from '@/components/ai/live-output';
import { ModelSelect } from '@/components/ai/model-select';
import { ProviderField } from '@/components/ai/provider-field';
import { SessionSpanField } from '@/components/ai/session-span-field';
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
import { catalogProvenanceLine } from '@/game/catalog-provenance';
import { useStore } from '@/hooks/use-store';
import { parseJobsQuery, serializeJobsQuery } from '@/lib/route-query';

// @lat: [[web-client#Web client#Islands and pages#AI cockpit screen]]
/** Inline field error; `message` is always passed, possibly undefined. */
function FieldError({ message }: { message: string | undefined }) {
  return message === undefined ? null : (
    <p className="text-xs text-destructive">{message}</p>
  );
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
  const config = useStore($config);
  const catalog = useStore($catalog);
  const [selectedJobId, setSelectedJobId] = useState<string | undefined>();
  const [job, setJob] = useState<JobView | undefined>();
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [progress, setProgress] = useState<JobProgressView | undefined>();
  const [error, setError] = useState<unknown>(undefined);

  const [provider, setProvider] = useState('ollama');
  const [providerChosen, setProviderChosen] = useState(false);
  const [model, setModel] = useState('');
  const [runCount, setRunCount] = useState('1');
  const [days, setDays] = useState('365');
  const [seasonId, setSeasonId] = useState('');
  const [seeds, setSeeds] = useState('');
  const [maxParallel, setMaxParallel] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [resume, setResume] = useState(false);
  const [allowSmallSample, setAllowSmallSample] = useState(false);
  const [starting, setStarting] = useState(false);
  const [streamDone, setStreamDone] = useState(false);
  const [observability, setObservability] = useState('');
  const [perturbation, setPerturbation] = useState('');
  const [sessionSpan, setSessionSpan] = useState('1');
  const [outputView, setOutputView] = useState<'log' | 'timeline'>('timeline');
  const [timeline, setTimeline] = useState<TimelineEntry[]>([]);
  const timelineSeq = useRef(0);
  const logSeq = useRef(0);
  const pushTimeline = (entry: Omit<TimelineEntry, 'id'>): void => {
    timelineSeq.current += 1;
    const id = timelineSeq.current;
    setTimeline((current) => [...current.slice(-199), { ...entry, id }]);
  };
  // Server log seqs are monotonic even after ring drops; mirror that so
  // replayed or polled lines never collide with streamed ones as React keys.
  const adoptLogs = useCallback((lines: readonly LogLine[]): void => {
    setLogs([...lines]);
    logSeq.current = lines.reduce(
      (next, line) => Math.max(next, line.seq + 1),
      logSeq.current,
    );
  }, []);
  const [startError, setStartError] = useState<unknown>(undefined);

  const providerKeys = config.data?.providerKeys;
  const providerUnavailable = useCallback(
    (value: string): boolean =>
      (value === 'openrouter' &&
        providerKeys !== undefined &&
        !providerKeys.openrouter.configured) ||
      (value === 'opencode' &&
        providerKeys !== undefined &&
        !providerKeys.opencode.configured),
    [providerKeys],
  );
  // The client keeps one model catalog per identity: a changed key, Ollama
  // address, or context must not reuse the previous catalog or its error.
  const catalogKey = (value: string): string => {
    if (value === 'ollama') {
      return `ollama:${config.data?.ollamaBaseUrl ?? ''}:${
        config.data?.ollamaContextTokens ?? ''
      }`;
    }
    if (value === 'openrouter') {
      return `openrouter:${providerKeys?.openrouter.masked ?? 'none'}`;
    }
    if (value === 'opencode') {
      return `opencode:${providerKeys?.opencode.masked ?? 'none'}:${
        config.data?.opencodeBaseUrl ?? ''
      }`;
    }
    return value;
  };

  const validation = useMemo<Record<string, string>>(() => {
    const errors: Record<string, string> = {};
    if (providerUnavailable(provider)) {
      errors['provider'] = 'Add a provider key in Settings.';
    }
    if (model.trim() === '') errors['model'] = 'Select a model.';
    const runTotal = Number(runCount);
    if (
      runCount.trim() !== '' &&
      (!Number.isSafeInteger(runTotal) ||
        runTotal < 1 ||
        runTotal > JOB_RUNS_MAX)
    ) {
      errors['runs'] = `Runs must be 1-${JOB_RUNS_MAX}.`;
    }
    const dayCount = Number(days);
    if (
      days.trim() !== '' &&
      (!Number.isSafeInteger(dayCount) ||
        dayCount < 1 ||
        dayCount > JOB_DAYS_MAX)
    ) {
      errors['days'] = `Days must be 1-${JOB_DAYS_MAX}.`;
    }
    if (resume && seasonId.trim() === '') {
      errors['seasonId'] = 'Resume needs the existing season id.';
    }
    return errors;
  }, [provider, providerUnavailable, model, runCount, days, resume, seasonId]);
  const canLaunch = Object.keys(validation).length === 0 && !starting;

  const changeProvider = (value: string): void => {
    setProviderChosen(true);
    setProvider(value);
    setModel('');
  };

  // Until the operator picks a provider, prefer the first configured live one.
  useEffect(() => {
    if (providerChosen || providerKeys === undefined) return;
    if (providerKeys.openrouter.configured) setProvider('openrouter');
    else if (providerKeys.opencode.configured) setProvider('opencode');
    else setProvider('ollama');
  }, [providerChosen, providerKeys]);

  useEffect(() => {
    const query = parseJobsQuery(window.location.search);
    if (query.job !== undefined) setSelectedJobId(query.job);
  }, []);

  useEffect(() => {
    const sync = (): void => {
      setSelectedJobId(parseJobsQuery(window.location.search).job);
    };
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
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
    setJob(undefined);
    setStreamDone(false);
    setLogs([]);
    setProgress(undefined);
    setTimeline([]);
    timelineSeq.current = 0;
    api
      .getJob(selectedJobId)
      .then((detail) => {
        if (!live) return;
        setJob(detail.job);
        adoptLogs(detail.logs);
        setProgress(detail.job.progress);
      })
      .catch((cause: unknown) => {
        if (live) setError(cause);
      });
    return () => {
      live = false;
    };
  }, [selectedJobId, adoptLogs]);

  // A finished job's stream is closed by the server; leaving the EventSource
  // subscribed would reconnect forever, so drop the URL on terminal status.
  const jobTerminal =
    streamDone ||
    job?.status === 'completed' ||
    job?.status === 'failed' ||
    job?.status === 'canceled';
  const { status: streamStatus } = useEventStream({
    url:
      selectedJobId === undefined || jobTerminal
        ? undefined
        : `/api/jobs/${encodeURIComponent(selectedJobId)}/events`,
    events: ['job_started', 'log', 'progress', 'job_finished'],
    onEvent: (_event, data) => {
      const entry = data as JobEvent;
      match(entry)
        .with({ kind: 'job_started' }, (e) => {
          pushTimeline({ at: e.at, text: 'Job started', tone: 'info' });
        })
        .with({ kind: 'log' }, (e) => {
          const seq = logSeq.current;
          logSeq.current += 1;
          setLogs((current) => [
            ...current,
            { seq, stream: e.stream, line: e.line, at: e.at },
          ]);
          if (
            /(error|fail|complete|start|attempt|season|phase|cancel|day)/i.test(
              e.line,
            )
          ) {
            pushTimeline({
              at: e.at,
              text: `${e.stream}: ${e.line.slice(0, 180)}`,
              tone: /error|fail/i.test(e.line) ? 'error' : 'info',
            });
          }
        })
        .with({ kind: 'progress' }, (e) => {
          setProgress(e.progress);
          pushTimeline({
            at: e.at,
            text: `Progress: ${describeProgress(e.progress)}`,
            tone: 'info',
          });
        })
        .with({ kind: 'job_finished' }, (e) => {
          setStreamDone(true);
          setJob((current) =>
            current === undefined ? current : { ...current, status: e.status },
          );
          pushTimeline({
            at: e.at,
            text: `Job ${e.status}${
              e.exitCode === undefined ? '' : ` (exit ${e.exitCode})`
            }`,
            tone: e.status === 'completed' ? 'ok' : 'error',
          });
          $jobs.revalidate();
          $runs.revalidate();
        })
        .otherwise(() => {});
    },
  });

  // Fallback when the event stream is down: poll the job detail so long jobs
  // stay observable. SSE replay resumes from its last event id on reconnect.
  useEffect(() => {
    if (
      selectedJobId === undefined ||
      jobTerminal ||
      (streamStatus !== 'reconnecting' && streamStatus !== 'closed')
    ) {
      return;
    }
    const timer = setInterval(() => {
      void api
        .getJob(selectedJobId)
        .then((detail) => {
          setJob(detail.job);
          adoptLogs(detail.logs);
          setProgress(detail.job.progress);
        })
        .catch(() => {
          // keep the last good view
        });
    }, 5_000);
    return () => clearInterval(timer);
  }, [selectedJobId, jobTerminal, streamStatus, adoptLogs]);

  const start = (): void => {
    setStartError(undefined);
    if (starting || Object.keys(validation).length > 0) return;
    const seedList = seeds
      .split(',')
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    const body: JobRequest = {
      kind: 'season',
      provider: provider as ProviderId,
      models: [model.trim()],
      ...(seasonId.trim() === '' ? {} : { seasonId: seasonId.trim() }),
      ...(runCount.trim() === '' ? {} : { runs: Number(runCount) }),
      ...(days.trim() === '' ? {} : { days: Number(days) }),
      ...(seedList.length === 0 ? {} : { seeds: seedList }),
      ...(maxParallel.trim() === ''
        ? {}
        : { maxParallel: Number(maxParallel) }),
      ...(sessionSpan === '1'
        ? {}
        : { sessionSpanDays: Number(sessionSpan) as SessionSpanDays }),
      ...(difficulty === ''
        ? {}
        : {
            difficulty: difficulty as 'standard' | 'hard' | 'stress',
          }),
      ...(resume ? { resume: true } : {}),
      ...(allowSmallSample ? { allowSmallSample: true } : {}),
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
    setStarting(true);
    void api
      .startJob(body)
      .then((response) => {
        $jobs.revalidate();
        selectJob(response.job.jobId);
      })
      .catch(setStartError)
      .finally(() => setStarting(false));
  };

  const launchRef = useRef<() => void>(() => {});
  useEffect(() => {
    launchRef.current = start;
  });
  // Ctrl/Cmd+Enter launches from anywhere on the page without a focusable
  // wrapper around the whole cockpit.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent): void => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        launchRef.current();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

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

      {catalog.data === undefined ? null : (
        <section
          aria-label="Catalog provenance"
          className="text-xs text-muted-foreground"
        >
          <span className="font-medium text-foreground">
            Catalog provenance
          </span>{' '}
          <span
            className="font-mono"
            title={catalog.data.contentHash}
          >
            {catalogProvenanceLine({
              contentHash: catalog.data.contentHash,
              counts: catalog.data.counts,
            }) ?? 'provenance not published'}
          </span>
        </section>
      )}

      {config.error === undefined ? null : (
        <div className="space-y-2 rounded border border-destructive/40 p-3 text-sm">
          <p className="font-medium text-destructive">
            Configuration unavailable
          </p>
          <p className="text-xs text-muted-foreground">
            {config.error instanceof Error
              ? config.error.message
              : String(config.error)}
          </p>
          <Button
            size="sm"
            variant="outline"
            onClick={() => $config.revalidate()}
          >
            Retry
          </Button>
        </div>
      )}

      <div className="grid gap-4 xl:grid-cols-[minmax(0,320px)_minmax(0,1fr)_minmax(0,320px)]">
        <Card className="self-start">
          <CardHeader>
            <CardTitle>Configure</CardTitle>
            <CardDescription>
              Jobs run on this machine; configure a season below.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <ProviderField
              provider={provider}
              onChange={changeProvider}
              unavailable={providerUnavailable}
            />
            <FieldError message={validation['provider']} />
            <div className="block text-sm">
              <span className="mb-1 block text-muted-foreground">Model</span>
              <ModelSelect
                provider={provider}
                value={model}
                onChange={setModel}
                cacheKey={catalogKey(provider)}
              />
              <FieldError message={validation['model']} />
            </div>
            <SessionSpanField value={sessionSpan} onChange={setSessionSpan} />
            <div className="block text-sm">
              <span className="mb-1 block text-muted-foreground">
                Season id (optional)
              </span>
              <Input
                aria-label="Season id"
                value={seasonId}
                onChange={(event) => setSeasonId(event.target.value)}
              />
              <FieldError message={validation['seasonId']} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="block text-sm">
                <span className="mb-1 block text-muted-foreground">Runs</span>
                <Input
                  aria-label="Runs"
                  value={runCount}
                  onChange={(event) => setRunCount(event.target.value)}
                />
                <FieldError message={validation['runs']} />
              </div>
              <div className="block text-sm">
                <span className="mb-1 block text-muted-foreground">Days</span>
                <Input
                  aria-label="Days"
                  value={days}
                  onChange={(event) => setDays(event.target.value)}
                />
                <FieldError message={validation['days']} />
              </div>
            </div>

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
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Perturbation only rewrites wording, names, order or units;
                    prices, rules and results stay unchanged.
                  </p>
                </div>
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
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={allowSmallSample}
                    onChange={(event) =>
                      setAllowSmallSample(event.target.checked)
                    }
                  />
                  Keep a small-sample board (under 5 runs per model)
                </label>
              </div>
            </details>

            <Button className="w-full" onClick={start} disabled={!canLaunch}>
              {starting ? 'Launching…' : 'Launch job'}
            </Button>
            <ErrorState error={startError} />
          </CardContent>
        </Card>

        <LiveOutput
          job={job}
          progress={progress}
          logs={logs}
          error={error}
          outputView={outputView}
          onOutputView={setOutputView}
          streamStatus={streamStatus}
          timeline={timeline}
          cancelDisabled={
            selectedJobId === undefined || job?.status !== 'running'
          }
          onCancel={cancel}
          onClearLogs={() => setLogs([])}
        />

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
                <dt className="text-muted-foreground">Provider</dt>
                <dd className="text-right">{provider}</dd>
                <dt className="text-muted-foreground">Model</dt>
                <dd className="truncate text-right">{model || 'none'}</dd>
                <dt className="text-muted-foreground">Horizon</dt>
                <dd className="text-right">
                  {days === '' ? 'season default' : `${days} days`}
                </dd>
                <dt className="text-muted-foreground">Session span</dt>
                <dd className="text-right">
                  {sessionSpan === '1' ? '1 day' : `${sessionSpan} days`}
                </dd>
                <dt className="text-muted-foreground">Seeds</dt>
                <dd className="text-right">{seeds || 'default'}</dd>
                <dt className="text-muted-foreground">Perturbation</dt>
                <dd className="text-right">
                  {perturbation || 'default (baseline)'}
                </dd>
                <dt className="text-muted-foreground">Observability</dt>
                <dd className="text-right">{observability || 'default'}</dd>
                {provider === 'ollama' ? (
                  <>
                    <dt className="text-muted-foreground">Ollama</dt>
                    <dd className="truncate text-right">
                      {config.data?.ollamaBaseUrl ?? 'unknown'}
                    </dd>
                    <dt className="text-muted-foreground">Ollama context</dt>
                    <dd className="text-right">
                      {config.data?.ollamaContextTokens === null ||
                      config.data?.ollamaContextTokens === undefined
                        ? 'Ollama default'
                        : `${config.data.ollamaContextTokens} tokens`}
                    </dd>
                  </>
                ) : null}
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

          <JobList
            jobs={jobItems}
            selectedJobId={selectedJobId}
            onSelect={selectJob}
          />

          <RecentRuns runs={aiRuns} loading={runs.loading} />
        </div>
      </div>
    </div>
  );
}

export const AIScreen = withErrorBoundary(AIScreenInner, 'AI cockpit');
