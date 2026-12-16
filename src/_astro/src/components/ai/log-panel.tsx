import { type ReactElement, useEffect, useMemo, useState } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListCallbackRef,
} from 'react-window';
import type { JsonObject, JsonValue } from 'type-fest';
import type { LogLine } from '@/api/types.ts';

// @lat: [[web-client#Web client#Components#Log Panel]]
export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'raw';

export interface ParsedLogLine {
  readonly seq: number;
  readonly stream: 'stdout' | 'stderr';
  readonly at: string;
  readonly level: LogLevel;
  readonly message: string;
  readonly tool?: string;
  readonly raw: string;
}

/** Rows rendered at once; the server keeps a larger ring for scrolling back. */
const MAX_RENDERED_ROWS = 1_000;

const ROW_HEIGHT = 18;

/**
 * Parses one CLI log line.
 *
 * FarmBench logs JSON records (`{level, message, tool}`), while the season's
 * result envelope and stack traces are plain text - those stay raw.
 */
export function parseLogLine(log: LogLine): ParsedLogLine {
  const base = {
    seq: log.seq,
    stream: log.stream,
    at: log.at,
    raw: log.line,
  } as const;
  try {
    const parsed: JsonValue = JSON.parse(log.line);
    if (
      parsed !== null &&
      typeof parsed === 'object' &&
      !Array.isArray(parsed)
    ) {
      const record = parsed as JsonObject;
      const message = record['message'];
      if (typeof message === 'string') {
        const level = record['level'];
        return {
          ...base,
          level:
            level === 'debug' ||
            level === 'warn' ||
            level === 'error' ||
            level === 'info'
              ? level
              : 'info',
          message,
          ...(typeof record['tool'] === 'string'
            ? { tool: record['tool'] }
            : {}),
        };
      }
    }
  } catch {
    // Non-JSON output (result envelope, stack traces) stays raw.
  }
  return { ...base, level: 'raw', message: log.line };
}

const LEVEL_CLASS: Readonly<Record<LogLevel, string>> = {
  debug: 'text-muted-foreground',
  info: '',
  warn: 'text-amber-600 dark:text-amber-400',
  error: 'text-destructive',
  raw: 'text-muted-foreground',
};

function clockTime(at: string): string {
  const date = new Date(at);
  return Number.isNaN(date.getTime())
    ? at
    : date.toLocaleTimeString([], { hour12: false });
}

type LogRowProps = { lines: readonly ParsedLogLine[] };

function LogRow({
  index,
  lines,
  style,
  ariaAttributes,
}: RowComponentProps<LogRowProps>) {
  const line = lines[index];
  if (line === undefined) return null;
  return (
    <div
      {...ariaAttributes}
      style={style}
      className={`flex gap-2 ${LEVEL_CLASS[line.level]}`}
    >
      <span className="w-16 shrink-0 text-muted-foreground">
        {clockTime(line.at)}
      </span>
      <span className="w-10 shrink-0 uppercase">{line.level}</span>
      <span className="break-all">
        {line.tool === undefined ? '' : `[${line.tool}] `}
        {line.message}
      </span>
    </div>
  );
}

function logKey(index: number, data: LogRowProps): number {
  return data.lines[index]?.seq ?? index;
}

export interface LogPanelProps {
  readonly logs: readonly LogLine[];
  readonly onClear: () => void;
}

/** Structured, filterable view of a job's captured output. */
export function LogPanel({ logs, onClear }: LogPanelProps): ReactElement {
  const [level, setLevel] = useState<'all' | LogLevel>('all');
  const [stream, setStream] = useState<'all' | 'stdout' | 'stderr'>('all');
  const [search, setSearch] = useState('');
  const [follow, setFollow] = useState(true);
  const [listApi, setListApi] = useListCallbackRef(null);

  const parsed = useMemo(() => logs.map(parseLogLine), [logs]);
  const visible = useMemo(
    () =>
      parsed.filter(
        (line) =>
          (level === 'all' || line.level === level) &&
          (stream === 'all' || line.stream === stream) &&
          (search === '' ||
            line.message.toLowerCase().includes(search.toLowerCase())),
      ),
    [parsed, level, stream, search],
  );
  const shown = useMemo(() => visible.slice(-MAX_RENDERED_ROWS), [visible]);
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: ROW_HEIGHT,
    key: `${level}:${stream}:${search}`,
  });

  useEffect(() => {
    if (!follow || shown.length === 0) return;
    listApi?.scrollToRow({ index: shown.length - 1, align: 'end' });
  }, [shown, follow, listApi]);

  const text = (): string =>
    visible
      .map((line) => `${line.stream === 'stderr' ? '! ' : '  '}${line.raw}`)
      .join('\n');

  const download = (): void => {
    if (typeof document === 'undefined') return;
    const blob = new Blob([text()], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'farmbench-job.log';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <input
          aria-label="Search logs"
          placeholder="Search logs…"
          className="min-w-32 flex-1 rounded border bg-background px-2 py-1"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          aria-label="Log level"
          className="rounded border bg-background px-2 py-1"
          value={level}
          onChange={(event) => setLevel(event.target.value as 'all' | LogLevel)}
        >
          <option value="all">All levels</option>
          <option value="info">info</option>
          <option value="warn">warn</option>
          <option value="error">error</option>
          <option value="debug">debug</option>
          <option value="raw">raw</option>
        </select>
        <select
          aria-label="Log stream"
          className="rounded border bg-background px-2 py-1"
          value={stream}
          onChange={(event) =>
            setStream(event.target.value as 'all' | 'stdout' | 'stderr')
          }
        >
          <option value="all">All streams</option>
          <option value="stdout">stdout</option>
          <option value="stderr">stderr</option>
        </select>
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={follow}
            onChange={(event) => setFollow(event.target.checked)}
          />
          Auto-scroll
        </label>
        <button
          type="button"
          className="rounded border px-2 py-1 text-sm hover:bg-muted"
          onClick={() => void navigator.clipboard?.writeText(text())}
        >
          Copy
        </button>
        <button
          type="button"
          className="rounded border px-2 py-1 text-sm hover:bg-muted"
          onClick={download}
        >
          Download
        </button>
        <button
          type="button"
          className="rounded border px-2 py-1 text-sm hover:bg-muted"
          onClick={onClear}
        >
          Clear view
        </button>
      </div>
      <div role="log" aria-label="AI job output">
        {shown.length === 0 ? (
          <p className="min-h-48 rounded bg-muted p-3 font-mono text-xs text-muted-foreground">
            Waiting for output…
          </p>
        ) : (
          <List
            className="min-h-48 rounded bg-muted p-3 font-mono text-xs"
            style={{ maxHeight: 480 }}
            rowCount={shown.length}
            rowHeight={rowHeight}
            rowComponent={LogRow}
            rowProps={{ lines: shown }}
            rowKey={logKey}
            defaultHeight={480}
            overscanCount={6}
            listRef={setListApi}
          />
        )}
      </div>
      {visible.length > shown.length ? (
        <p className="text-xs text-muted-foreground">
          Showing the newest {MAX_RENDERED_ROWS} of {visible.length} matching
          lines.
        </p>
      ) : null}
    </div>
  );
}
