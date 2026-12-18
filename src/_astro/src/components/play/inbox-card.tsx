import { useEffect, useState } from 'react';
import { isString } from 'remeda';
import type { JsonValue } from 'type-fest';
import type { InboxEntryView } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { toolLabel } from '@/game/tool-labels';
import { money, shortTime } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Inbox Card]]
function formatDetail(key: string, value: string | number | boolean): string {
  if (typeof value === 'number' && key.toLowerCase().endsWith('cents')) {
    return money(value);
  }
  return String(value);
}

function readDismissed(storageKey: string): ReadonlySet<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(storageKey);
    const parsed: JsonValue = raw === null ? [] : JSON.parse(raw);
    return new Set(Array.isArray(parsed) ? parsed.filter(isString) : []);
  } catch {
    return new Set();
  }
}

export function InboxCard({
  inbox,
  sessionId,
}: {
  inbox: readonly InboxEntryView[] | undefined;
  sessionId: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const [toolFilter, setToolFilter] = useState('');
  const storageKey = `farmbench:inbox:dismissed:${sessionId}`;
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(() =>
    readDismissed(storageKey),
  );
  useEffect(() => {
    setDismissed(readDismissed(storageKey));
  }, [storageKey]);
  const persist = (next: ReadonlySet<string>) => {
    setDismissed(next);
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(storageKey, JSON.stringify([...next]));
    } catch {
      // dismissal is a convenience; storage failure is non-fatal
    }
  };
  const undismissed = (inbox ?? []).filter((entry) => !dismissed.has(entry.id));
  const toolNames = [...new Set(undismissed.map((entry) => entry.tool))].sort();
  const entries = undismissed.filter(
    (entry) => toolFilter === '' || entry.tool === toolFilter,
  );
  const visible = expanded ? entries : entries.slice(0, 3);

  const dismiss = (id: string) => {
    persist(new Set([...dismissed, id]));
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-2">
        <div>
          <CardTitle className="flex items-center gap-2">
            Inbox
            {entries.length === 0 ? null : (
              <Badge variant="secondary">{entries.length}</Badge>
            )}
          </CardTitle>
          <CardDescription>
            Results from informational tools. Nothing here was executed.
          </CardDescription>
        </div>
        {entries.length === 0 ? null : (
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              persist(
                new Set([...dismissed, ...entries.map((entry) => entry.id)]),
              )
            }
          >
            Clear
          </Button>
        )}
      </CardHeader>
      <CardContent className="space-y-2">
        {toolNames.length > 1 ? (
          <select
            aria-label="Filter inbox by tool"
            className="w-full rounded border bg-background px-2 py-1 text-sm"
            value={toolFilter}
            onChange={(event) => setToolFilter(event.target.value)}
          >
            <option value="">All tools</option>
            {toolNames.map((tool) => (
              <option key={tool} value={tool}>
                {toolLabel(tool)}
              </option>
            ))}
          </select>
        ) : null}
        {visible.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Information from read-only tools will appear here.
          </p>
        ) : (
          <ul className="space-y-2">
            {visible.map((entry) => (
              <li key={entry.id} className="rounded border p-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary">{toolLabel(entry.tool)}</Badge>
                  <Badge variant="outline">{entry.code}</Badge>
                  <span className="ml-auto text-muted-foreground">
                    {shortTime(entry.at)}
                  </span>
                  <button
                    type="button"
                    aria-label={`Dismiss ${toolLabel(entry.tool)} message`}
                    onClick={() => dismiss(entry.id)}
                    className="rounded px-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  >
                    ×
                  </button>
                </div>
                <p className="mt-1 max-h-64 overflow-auto whitespace-pre-wrap">
                  {entry.text}
                </p>
                {entry.raw === undefined ? null : (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-muted-foreground">
                      Raw data
                    </summary>
                    <pre className="mt-1 max-h-48 overflow-auto rounded bg-muted p-2 text-[11px]">
                      {entry.raw}
                    </pre>
                  </details>
                )}
                {entry.details === undefined ? null : (
                  <dl className="mt-1 grid grid-cols-2 gap-x-3">
                    {Object.entries(entry.details).map(([key, value]) => (
                      <div key={key} className="contents">
                        <dt className="text-muted-foreground">{key}</dt>
                        <dd className="text-right tabular-nums">
                          {formatDetail(key, value)}
                        </dd>
                      </div>
                    ))}
                  </dl>
                )}
              </li>
            ))}
          </ul>
        )}
        {entries.length > 3 ? (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setExpanded((value) => !value)}
          >
            {expanded ? 'Show latest' : `Show all ${entries.length}`}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
