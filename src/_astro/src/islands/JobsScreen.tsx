import { useEffect, useRef, useState } from 'react';
import { api } from '@/api/client';
import {
  $jobDetail,
  $jobs,
  jobStatusFilter,
  selectedJobId,
} from '@/api/queries';
import type {
  JobEvent,
  JobProgressView,
  JobRequest,
  JobView,
  LogLine,
} from '@/api/types.ts';
import { withErrorBoundary } from '@/components/common/error-boundary';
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
import { shortTime } from '@/lib/format';
import { parseJobsQuery, serializeJobsQuery } from '@/lib/route-query';

function JobsScreenInner() {
  const jobs = useStore($jobs);
  const status = useStore(jobStatusFilter);
  const detail = useStore($jobDetail);
  const [selectedJob, setSelectedJob] = useState<string | undefined>(undefined);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const [progress, setProgress] = useState<JobProgressView | undefined>(
    undefined,
  );
  const [submitError, setSubmitError] = useState<unknown>(undefined);
  const [logsFollow, setLogsFollow] = useState(true);
  const logRef = useRef<HTMLPreElement>(null);

  const [kind, setKind] = useState<'run' | 'season'>('season');
  const [provider, setProvider] = useState('mock');
  const [models, setModels] = useState('mock-model');
  const [runs, setRuns] = useState('1');
  const [days, setDays] = useState('5');
  const [seasonId, setSeasonId] = useState('');
  const [driver, setDriver] = useState<
    'noop_loop' | 'scripted_farm_year' | 'ai'
  >('scripted_farm_year');
  const [runModel, setRunModel] = useState('');
  const [seed, setSeed] = useState('1');
  const [years, setYears] = useState('1');

  useEffect(() => {
    const sync = () => {
      const query = parseJobsQuery(window.location.search);
      setSelectedJob(query.job);
      selectedJobId.set(query.job);
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useEffect(() => {
    if (detail.data !== undefined) {
      setLogs([...detail.data.logs]);
      setProgress(detail.data.job.progress);
    }
  }, [detail.data]);

  useEffect(() => {
    if (logsFollow) {
      logRef.current?.scrollTo({ top: logRef.current.scrollHeight });
    }
  }, [logs, logsFollow]);

  const selectJob = (jobId: string | undefined) => {
    setSelectedJob(jobId);
    selectedJobId.set(jobId);
    setLogs([]);
    setProgress(undefined);
    window.history.pushState(
      null,
      '',
      `/jobs?${serializeJobsQuery(jobId === undefined ? {} : { job: jobId })}`,
    );
  };

  useEventStream({
    url:
      selectedJob === undefined
        ? undefined
        : `/api/jobs/${encodeURIComponent(selectedJob)}/events`,
    events: ['job_started', 'log', 'progress', 'job_finished'],
    onEvent: (_event, data) => {
      const event = data as JobEvent;
      switch (event.kind) {
        case 'log':
          setLogs((current) => [
            ...current,
            {
              seq: current.length,
              stream: event.stream,
              line: event.line,
              at: event.at,
            },
          ]);
          break;
        case 'progress':
          setProgress(event.progress);
          break;
        case 'job_finished':
          $jobs.revalidate();
          $jobDetail.revalidate();
          break;
        default:
          break;
      }
    },
  });

  const submit = () => {
    setSubmitError(undefined);
    let body: JobRequest;
    if (kind === 'run') {
      if (driver === 'ai' && runModel.trim() === '') {
        setSubmitError(new Error('AI driver requires a model'));
        return;
      }
      body = {
        kind: 'run',
        driver,
        ...(seed.trim() === '' ? {} : { seed: seed.trim() }),
        ...(years.trim() === '' ? {} : { years: Number(years) }),
        ...(driver === 'ai' ? { provider, model: runModel.trim() } : {}),
      };
    } else {
      const modelList = models
        .split(',')
        .map((model) => model.trim())
        .filter((model) => model.length > 0);
      if (modelList.length === 0) {
        setSubmitError(new Error('At least one model is required'));
        return;
      }
      body = {
        kind: 'season',
        provider: provider as 'mock' | 'scripted' | 'openrouter' | 'ollama',
        models: modelList,
        ...(seasonId.trim() === '' ? {} : { seasonId: seasonId.trim() }),
        ...(runs.trim() === '' ? {} : { runs: Number(runs) }),
        ...(days.trim() === '' ? {} : { days: Number(days) }),
      };
    }
    void api
      .startJob(body)
      .then((response) => {
        $jobs.revalidate();
        selectJob(response.job.jobId);
      })
      .catch(setSubmitError);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Jobs</h1>
        <p className="text-sm text-muted-foreground">
          AI runs and seasons execute as child processes with live logs.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>New job</CardTitle>
          <CardDescription>
            argv is built server-side from validated fields; no shell is used.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-wrap items-end gap-2">
            <div className="text-sm">
              <span className="mb-1 block text-muted-foreground">Kind</span>
              <select
                className="rounded border bg-background px-2 py-1"
                value={kind}
                onChange={(event) =>
                  setKind(event.target.value as 'run' | 'season')
                }
              >
                <option value="season">Season</option>
                <option value="run">Run</option>
              </select>
            </div>
            {kind === 'run' ? (
              <>
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Driver
                  </span>
                  <select
                    className="rounded border bg-background px-2 py-1"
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
                    <option value="scripted_farm_year">
                      scripted_farm_year
                    </option>
                    <option value="noop_loop">noop_loop</option>
                    <option value="ai">ai</option>
                  </select>
                </div>
                {driver === 'ai' ? (
                  <>
                    <div className="text-sm">
                      <span className="mb-1 block text-muted-foreground">
                        Provider
                      </span>
                      <select
                        aria-label="Run provider"
                        className="rounded border bg-background px-2 py-1"
                        value={provider}
                        onChange={(event) => setProvider(event.target.value)}
                      >
                        <option value="mock">mock</option>
                        <option value="scripted">scripted</option>
                        <option value="openrouter">openrouter</option>
                        <option value="ollama">ollama</option>
                      </select>
                    </div>
                    <div className="text-sm">
                      <span className="mb-1 block text-muted-foreground">
                        Model
                      </span>
                      <Input
                        aria-label="Run model"
                        className="w-48"
                        value={runModel}
                        onChange={(event) => setRunModel(event.target.value)}
                      />
                    </div>
                  </>
                ) : null}
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Seed</span>
                  <Input
                    aria-label="Seed"
                    className="w-28"
                    value={seed}
                    onChange={(event) => setSeed(event.target.value)}
                  />
                </div>
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Years
                  </span>
                  <Input
                    aria-label="Years"
                    className="w-24"
                    value={years}
                    onChange={(event) => setYears(event.target.value)}
                  />
                </div>
              </>
            ) : (
              <>
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Provider
                  </span>
                  <select
                    className="rounded border bg-background px-2 py-1"
                    value={provider}
                    onChange={(event) => setProvider(event.target.value)}
                  >
                    <option value="mock">mock</option>
                    <option value="scripted">scripted</option>
                    <option value="openrouter">openrouter</option>
                    <option value="ollama">ollama</option>
                  </select>
                </div>
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Models (comma separated)
                  </span>
                  <Input
                    aria-label="Models"
                    className="w-64"
                    value={models}
                    onChange={(event) => setModels(event.target.value)}
                  />
                </div>
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Runs</span>
                  <Input
                    aria-label="Runs"
                    className="w-24"
                    value={runs}
                    onChange={(event) => setRuns(event.target.value)}
                  />
                </div>
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">Days</span>
                  <Input
                    aria-label="Days"
                    className="w-24"
                    value={days}
                    onChange={(event) => setDays(event.target.value)}
                  />
                </div>
                <div className="text-sm">
                  <span className="mb-1 block text-muted-foreground">
                    Season ID (optional)
                  </span>
                  <Input
                    aria-label="Season ID"
                    className="w-48"
                    value={seasonId}
                    onChange={(event) => setSeasonId(event.target.value)}
                  />
                </div>
              </>
            )}
            <Button onClick={submit}>Start job</Button>
          </div>
          {submitError === undefined ? null : (
            <p role="alert" className="text-sm text-destructive">
              {submitError instanceof Error
                ? submitError.message
                : String(submitError)}
            </p>
          )}
        </CardContent>
      </Card>

      <div className="flex items-center gap-2">
        <select
          className="rounded border bg-background px-2 py-1 text-sm"
          value={status}
          onChange={(event) => jobStatusFilter.set(event.target.value)}
        >
          <option value="">All statuses</option>
          {['queued', 'running', 'completed', 'failed', 'canceled'].map(
            (entry) => (
              <option key={entry} value={entry}>
                {entry}
              </option>
            ),
          )}
        </select>
        <Button size="sm" variant="outline" onClick={() => $jobs.revalidate()}>
          Refresh
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Job list</CardTitle>
          <CardDescription>{jobs.data?.jobs.length ?? 0} jobs</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {(jobs.data?.jobs ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {jobs.loading ? 'Loading jobs…' : 'No jobs yet.'}
            </p>
          ) : (
            <ul className="space-y-1">
              {(jobs.data?.jobs ?? []).map((job: JobView) => (
                <li key={job.jobId}>
                  <button
                    type="button"
                    onClick={() => selectJob(job.jobId)}
                    className={`flex w-full flex-wrap items-center gap-2 rounded border px-3 py-2 text-left text-sm ${
                      selectedJob === job.jobId
                        ? 'bg-muted'
                        : 'hover:bg-muted/40'
                    }`}
                  >
                    <StatusBadge status={job.status} />
                    <span className="font-mono text-xs">
                      {job.jobId.slice(0, 8)}
                    </span>
                    <Badge variant="outline">{job.kind}</Badge>
                    <span className="text-muted-foreground">
                      {job.argvSummary}
                    </span>
                    <span className="ml-auto text-xs text-muted-foreground">
                      {shortTime(job.startedAt ?? job.createdAt)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      {selectedJob === undefined ? null : (
        <Card>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Job detail</CardTitle>
              <CardDescription className="font-mono text-xs">
                {selectedJob}
              </CardDescription>
            </div>
            <Button
              size="sm"
              variant="destructive"
              onClick={() => {
                void api.cancelJob(selectedJob).then(() => {
                  $jobs.revalidate();
                  $jobDetail.revalidate();
                });
              }}
            >
              Cancel
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {detail.data === undefined ? (
              <p className="text-sm text-muted-foreground">Loading job…</p>
            ) : (
              <div className="flex flex-wrap gap-2 text-sm">
                <StatusBadge status={detail.data.job.status} />
                <Badge variant="outline">{detail.data.job.kind}</Badge>
                <Badge variant="outline">
                  exit {detail.data.job.exitCode ?? '—'}
                </Badge>
                {progress === undefined ? null : (
                  <>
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
                  </>
                )}
              </div>
            )}
            <div className="flex items-center gap-2">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={logsFollow}
                  onChange={(event) => setLogsFollow(event.target.checked)}
                />
                Auto-scroll
              </label>
              <Button size="sm" variant="outline" onClick={() => setLogs([])}>
                Clear view
              </Button>
            </div>
            <pre
              ref={logRef}
              role="log"
              aria-label="Job log"
              className="max-h-96 overflow-auto rounded bg-muted p-3 text-xs"
            >
              {logs
                .map(
                  (log) =>
                    `${log.stream === 'stderr' ? '! ' : '  '}${log.line}`,
                )
                .join('\n')}
            </pre>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const variant =
    status === 'failed'
      ? 'destructive'
      : status === 'running'
        ? 'secondary'
        : 'outline';
  return <Badge variant={variant}>{status}</Badge>;
}

export const JobsScreen = withErrorBoundary(JobsScreenInner, 'Jobs');
