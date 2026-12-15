import type { ReactElement } from 'react';
import type { ConnectionStatus } from '@/api/sse';
import type { JobProgressView, JobView, LogLine } from '@/api/types.ts';
import { LogPanel } from '@/components/ai/log-panel';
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

// @lat: [[operator-dashboard#Web client#Components#Live Output Panel]]
export interface TimelineEntry {
  readonly id: number;
  readonly at: string;
  readonly text: string;
  readonly tone: 'info' | 'ok' | 'error';
}

export function StatusBadge({ status }: { status: string }): ReactElement {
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

/** Elapsed job time, shown only after the client loads the job detail. */
function jobDuration(job: JobView): string {
  const start =
    job.startedAt === undefined ? Number.NaN : Date.parse(job.startedAt);
  const end =
    job.finishedAt === undefined ? Date.now() : Date.parse(job.finishedAt);
  if (Number.isNaN(start) || Number.isNaN(end)) return 'duration unknown';
  const seconds = Math.max(0, Math.round((end - start) / 1000));
  return seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

export interface LiveOutputProps {
  readonly job: JobView | undefined;
  readonly progress: JobProgressView | undefined;
  readonly logs: readonly LogLine[];
  readonly error: unknown;
  readonly outputView: 'log' | 'timeline';
  readonly onOutputView: (view: 'log' | 'timeline') => void;
  readonly streamStatus: ConnectionStatus;
  readonly timeline: readonly TimelineEntry[];
  readonly cancelDisabled: boolean;
  readonly onCancel: () => void;
  readonly onClearLogs: () => void;
}

/** Live provider output: status, progress badges, log/timeline views. */
export function LiveOutput({
  job,
  progress,
  logs,
  error,
  outputView,
  onOutputView,
  streamStatus,
  timeline,
  cancelDisabled,
  onCancel,
  onClearLogs,
}: LiveOutputProps): ReactElement {
  return (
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
          {job?.exitCode === undefined ? null : (
            <Badge variant="outline">exit {job.exitCode}</Badge>
          )}
          {job === undefined ? null : (
            <Badge variant="outline">{jobDuration(job)}</Badge>
          )}
          {job?.seasonId === undefined ? null : (
            <a
              className="text-xs underline"
              href={`/runs?season=${encodeURIComponent(job.seasonId)}`}
            >
              Season artifacts
            </a>
          )}
          <Button
            size="sm"
            variant="destructive"
            disabled={cancelDisabled}
            onClick={onCancel}
          >
            Cancel
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {progress === undefined ? null : (
          <div aria-live="polite" className="flex flex-wrap gap-2 text-sm">
            {progress.attemptsDone === undefined ? null : (
              <Badge variant="outline">
                attempts {progress.attemptsDone}/{progress.attemptsTotal ?? '?'}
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
              onOutputView(event.target.value as 'log' | 'timeline')
            }
          >
            <option value="timeline">Timeline</option>
            <option value="log">Log</option>
          </select>
          {streamStatus === 'closed' ? null : (
            <Badge variant="outline">{streamStatus}</Badge>
          )}
        </div>
        {outputView === 'log' ? (
          <LogPanel logs={logs} onClear={onClearLogs} />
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
  );
}
