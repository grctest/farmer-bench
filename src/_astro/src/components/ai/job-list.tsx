import type { FocusEvent, ReactElement } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import type { JobView, RunListItem } from '@/api/types.ts';
import { StatusBadge } from '@/components/ai/live-output';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { money, shortTime } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Job List and Recent Runs]]
/** Runs longer than this window their rows; shorter ones stay in flow. */
const VIRTUALIZE_AT = 50;
const RUN_ROW_HEIGHT = 48;

/** Newest jobs, selectable to attach the live output view. */
export function JobList({
  jobs,
  selectedJobId,
  onSelect,
}: {
  readonly jobs: readonly JobView[];
  readonly selectedJobId: string | undefined;
  readonly onSelect: (jobId: string) => void;
}): ReactElement {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Jobs</CardTitle>
        <CardDescription>Click to attach the output view.</CardDescription>
      </CardHeader>
      <CardContent>
        {jobs.length === 0 ? (
          <p className="text-sm text-muted-foreground">No jobs yet.</p>
        ) : (
          <ul className="space-y-1">
            {jobs.slice(0, 10).map((entry) => (
              <li key={entry.jobId}>
                <button
                  type="button"
                  onClick={() => onSelect(entry.jobId)}
                  className={`flex w-full flex-wrap items-center gap-2 rounded border px-2 py-1.5 text-left text-xs ${
                    selectedJobId === entry.jobId
                      ? 'bg-muted'
                      : 'hover:bg-muted/50'
                  }`}
                >
                  <StatusBadge status={entry.status} />
                  <span className="font-mono">{entry.jobId.slice(0, 8)}</span>
                  <span className="text-muted-foreground">{entry.kind}</span>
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
  );
}

type RunRowProps = { runs: readonly RunListItem[] };

function RunRow({
  index,
  runs,
  style,
  ariaAttributes,
}: RowComponentProps<RunRowProps>) {
  const entry = runs[index];
  if (entry === undefined) return null;
  return (
    <li {...ariaAttributes} style={style} className="pb-1">
      <a
        href={`/runs?run=${encodeURIComponent(entry.runRef)}&tab=transcript`}
        className="block rounded border px-2 py-1.5 text-xs hover:bg-muted/50"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge variant="outline">{entry.outcome ?? 'running'}</Badge>
          <span className="font-mono">{entry.modelKey}</span>
          <span className="ml-auto tabular-nums">{money(entry.navCents)}</span>
        </div>
        <div className="mt-0.5 truncate text-muted-foreground">
          {entry.runId}
        </div>
      </a>
    </li>
  );
}

function runKey(index: number, data: RunRowProps): string {
  return data.runs[index]?.runRef ?? String(index);
}

/** Latest AI runs, linking into their transcripts. */
export function RecentRuns({
  runs,
  loading,
}: {
  readonly runs: readonly RunListItem[];
  readonly loading: boolean;
}): ReactElement {
  const listRef = useListRef(null);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: RUN_ROW_HEIGHT,
    key: runs.length,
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
  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent decisions</CardTitle>
        <CardDescription>
          Open a run's transcript to inspect each tool call.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {runs.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {loading ? 'Loading runs…' : 'No AI runs yet.'}
          </p>
        ) : runs.length > VIRTUALIZE_AT ? (
          <List
            tagName="ul"
            className="max-h-80"
            rowCount={runs.length}
            rowHeight={rowHeight}
            rowComponent={RunRow}
            rowProps={{ runs }}
            rowKey={runKey}
            defaultHeight={320}
            overscanCount={4}
            listRef={listRef}
            onFocus={keepFocusedRowVisible}
          />
        ) : (
          <ul className="space-y-1">
            {runs.map((entry) => (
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
  );
}
