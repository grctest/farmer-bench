import { useState } from 'react';
import { api } from '@/api/client';
import type {
  SessionDetail,
  TimelineView,
  TranscriptView,
} from '@/api/types.ts';
import { ErrorState } from '@/components/common/states';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { type Resource, useResource } from '@/hooks/use-resource';
import { shortTime } from '@/lib/format';
import type { DeskProps } from './desk-types.ts';

type HistoryTab = 'transcript' | 'timeline' | 'inbox';

const TABS: readonly { id: HistoryTab; label: string }[] = [
  { id: 'transcript', label: 'Transcript' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'inbox', label: 'Inbox' },
];

const PAGE_SIZE = 50;
const SNIPPET_LENGTH = 240;

function snippet(text: string): string {
  return text.length > SNIPPET_LENGTH
    ? `${text.slice(0, SNIPPET_LENGTH)}…`
    : text;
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
          <ul className="space-y-2">
            {entries.map((entry) => (
              <li
                key={entry.seq}
                className="border-b pb-2 text-sm last:border-b-0"
              >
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
              </li>
            ))}
          </ul>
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
          <ol className="space-y-2">
            {entries.map((entry) => (
              <li
                key={`${entry.kind}-${entry.seq}`}
                className="flex flex-wrap items-baseline gap-2 border-b pb-2 text-sm last:border-b-0"
              >
                <span className="w-14 shrink-0 font-mono text-xs text-muted-foreground">
                  t{entry.tick}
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
          <ul className="space-y-2">
            {entries.map((entry) => (
              <li
                key={entry.id}
                className="border-b pb-2 text-sm last:border-b-0"
              >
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
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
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
  const summaryHref = `/runs?run=${encodeURIComponent(runRef)}&tab=summary`;
  const chips = [
    { label: 'Transcript entries', value: transcript.data?.total },
    { label: 'Provider turns', value: transcript.data?.providerTurnCount },
    { label: 'Timeline entries', value: timeline.data?.entries.length },
    {
      label: 'Inbox messages',
      value: detail === undefined ? undefined : (detail.inbox?.length ?? 0),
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
        ) : tab === 'timeline' ? (
          <TimelinePanel timeline={timeline} />
        ) : (
          <InboxPanel detail={detail} />
        )}
      </div>
    </section>
  );
}
