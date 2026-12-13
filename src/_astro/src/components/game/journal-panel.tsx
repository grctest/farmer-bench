import { useState } from 'react';
import type {
  EntityRecordView,
  InboxEntryView,
  SessionDetail,
  TurnContext,
  TurnResultView,
} from '@/api/types.ts';
import { Receipt } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { asRecord, summaryOf } from '@/game/format.ts';
import {
  explainCode,
  type JournalEntry,
  toolCategory,
} from '@/game/language.ts';
import {
  linkedRecordsFromCalls,
  linkedRecordsFromText,
} from '@/game/office-links';
import { money, titleCase } from '@/lib/format';

type Tab = 'turns' | 'inbox' | 'alerts' | 'deadlines';
type Filter = 'all' | 'crops' | 'animals' | 'money';

export function JournalPanel({
  context,
  detail,
  lastResult,
  journal,
  devMode,
  onOpenRecord,
}: {
  context: TurnContext | undefined;
  detail: SessionDetail | undefined;
  lastResult: TurnResultView | undefined;
  journal: readonly JournalEntry[];
  devMode: boolean;
  onOpenRecord?: (kind: string, id: string) => void;
}) {
  const [tab, setTab] = useState<Tab>('turns');
  const [filter, setFilter] = useState<Filter>('all');
  const matches = (category: string): boolean =>
    filter === 'all' || category === filter;
  const inbox = (detail?.inbox ?? []).filter((entry) =>
    matches(toolCategory(entry.tool)),
  );
  const alerts = (context?.alerts ?? []).filter((alert) =>
    matches(toolCategory(summaryOf(alert))),
  );
  const deadlines = (context?.deadlines ?? []).filter((deadline) =>
    matches(toolCategory(String(asRecord(deadline)['kind'] ?? ''))),
  );
  const entries = journal.filter((entry) => matches(entry.category));
  const counts: Record<Tab, number> = {
    turns: journal.length,
    inbox: detail?.inbox?.length ?? 0,
    alerts: context?.alerts.length ?? 0,
    deadlines: context?.deadlines.length ?? 0,
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Farm journal</CardTitle>
        <CardDescription>
          Plain-language results, messages, and what needs attention.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex flex-wrap gap-1">
          {(['turns', 'inbox', 'alerts', 'deadlines'] as const).map((entry) => (
            <button
              key={entry}
              type="button"
              onClick={() => setTab(entry)}
              className={`fb-focus rounded border px-2 py-1 text-xs capitalize ${
                tab === entry
                  ? 'bg-foreground text-background'
                  : 'hover:bg-muted'
              }`}
            >
              {entry} ({counts[entry]})
            </button>
          ))}
        </div>

        <select
          aria-label="Journal filter"
          className="w-full rounded border bg-background px-2 py-1 text-sm"
          value={filter}
          onChange={(event) => setFilter(event.target.value as Filter)}
        >
          <option value="all">Everything</option>
          <option value="crops">Crops</option>
          <option value="animals">Animals</option>
          <option value="money">Money</option>
        </select>

        <section aria-live="polite" aria-label={`Journal ${tab}`}>
          {tab === 'turns' ? (
            <TurnsTab
              entries={entries}
              records={context?.records ?? []}
              {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
              onOpenInbox={() => setTab('inbox')}
              lastResult={lastResult}
              devMode={devMode}
            />
          ) : tab === 'inbox' ? (
            <InboxTab
              entries={inbox}
              devMode={devMode}
              records={context?.records ?? []}
              {...(onOpenRecord === undefined ? {} : { onOpenRecord })}
            />
          ) : tab === 'alerts' ? (
            <AlertsTab alerts={alerts} />
          ) : (
            <DeadlinesTab deadlines={deadlines} />
          )}
        </section>
      </CardContent>
    </Card>
  );
}

function TurnsTab({
  entries,
  lastResult,
  devMode,
  records,
  onOpenRecord,
  onOpenInbox,
}: {
  entries: readonly JournalEntry[];
  lastResult: TurnResultView | undefined;
  devMode: boolean;
  records: readonly EntityRecordView[];
  onOpenRecord?: (kind: string, id: string) => void;
  onOpenInbox?: () => void;
}) {
  const groups = new Map<string, JournalEntry[]>();
  for (const entry of entries.slice(0, 10)) {
    const key = `Day ${entry.day} · ${entry.phase}`;
    const list = groups.get(key) ?? [];
    list.push(entry);
    groups.set(key, list);
  }
  return (
    <div className="space-y-2">
      {lastResult === undefined ? null : (
        <div className="fb-stamp">
          <Receipt
            title={explainCode(lastResult.code)}
            subtitle={`${lastResult.roundsLeft} actions left`}
            rows={lastResult.results.map((result, index) => ({
              label: result.name ?? `action ${index + 1}`,
              value: [
                explainCode(result.code),
                result.message,
                result.ignoredArgs === undefined ||
                result.ignoredArgs.length === 0
                  ? undefined
                  : `ignored: ${result.ignoredArgs.join(', ')}`,
              ]
                .filter((part): part is string => part !== undefined)
                .join(' · '),
              kind: result.ok ? 'credit' : 'debit',
            }))}
            footer={
              <span className="flex flex-wrap items-center gap-2">
                {lastResult.ok ? (
                  <span className="text-success">Batch accepted</span>
                ) : (
                  <span className="text-destructive">Batch had problems</span>
                )}
                {onOpenInbox === undefined ? null : (
                  <button
                    type="button"
                    onClick={onOpenInbox}
                    className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted"
                  >
                    View in inbox
                  </button>
                )}
              </span>
            }
          />
        </div>
      )}
      {lastResult === undefined
        ? null
        : lastResult.results.map((result, index) =>
            result.details === undefined ? null : (
              <details
                key={`${result.name ?? 'action'}-${index}`}
                className="rounded border p-2 text-xs"
              >
                <summary className="cursor-pointer text-muted-foreground">
                  {result.name ?? `action ${index + 1}`} details
                </summary>
                <dl className="mt-1 grid grid-cols-2 gap-x-3">
                  {Object.entries(result.details).map(([key, value]) => (
                    <div key={key} className="contents">
                      <dt className="text-muted-foreground">{key}</dt>
                      <dd className="text-right tabular-nums">
                        {typeof value === 'number' && /cents/i.test(key)
                          ? money(value)
                          : String(value)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
            ),
          )}
      {entries.length === 0 ? (
        <p className="text-xs text-muted-foreground">No turns yet.</p>
      ) : (
        [...groups.entries()].map(([key, list]) => (
          <div key={key} className="space-y-1">
            <h4 className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
              {key}
            </h4>
            <ul className="space-y-1">
              {list.map((entry) => (
                <li key={entry.id} className="rounded border p-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary">{entry.title}</Badge>
                  </div>
                  <p className="mt-1">{explainCode(entry.code)}</p>
                  <ul className="mt-0.5 space-y-0.5">
                    {entry.lines.map((line, index) => (
                      <li key={index}>{line}</li>
                    ))}
                  </ul>
                  {onOpenRecord === undefined ? null : (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {linkedRecordsFromCalls(entry.calls, records).map(
                        (link) => (
                          <button
                            key={`${link.kind}:${link.id}`}
                            type="button"
                            onClick={() => onOpenRecord(link.kind, link.id)}
                            className="rounded-full border px-1.5 py-0.5 text-[10px] hover:bg-muted"
                          >
                            {link.kind}: {link.id}
                          </button>
                        ),
                      )}
                    </div>
                  )}
                  {devMode && entry.calls !== undefined ? (
                    <details className="mt-1">
                      <summary className="cursor-pointer text-muted-foreground">
                        Developer: calls
                      </summary>
                      <pre className="mt-1 max-h-32 overflow-auto text-[11px]">
                        {entry.calls}
                      </pre>
                    </details>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </div>
  );
}

function InboxTab({
  entries,
  devMode,
  records,
  onOpenRecord,
}: {
  entries: readonly InboxEntryView[];
  devMode: boolean;
  records: readonly EntityRecordView[];
  onOpenRecord?: (kind: string, id: string) => void;
}) {
  if (entries.length === 0) {
    return <p className="text-xs text-muted-foreground">Nothing yet.</p>;
  }
  return (
    <ul className="space-y-1">
      {entries.slice(0, 10).map((entry) => (
        <li key={entry.id} className="rounded border p-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{entry.tool}</Badge>
            {entry.ok === undefined ? null : (
              <Badge variant={entry.ok ? 'outline' : 'destructive'}>
                {entry.ok ? 'done' : 'refused'}
              </Badge>
            )}
            <span className="text-muted-foreground">
              {explainCode(entry.code)}
            </span>
          </div>
          <p className="mt-1 max-h-32 overflow-auto whitespace-pre-wrap">
            {entry.text}
          </p>
          {onOpenRecord === undefined ? null : (
            <div className="mt-1 flex flex-wrap gap-1">
              {linkedRecordsFromText(
                `${entry.text} ${entry.raw ?? ''} ${JSON.stringify(entry.details ?? {})}`,
                records,
              ).map((link) => (
                <button
                  key={`${link.kind}:${link.id}`}
                  type="button"
                  onClick={() => onOpenRecord(link.kind, link.id)}
                  className="rounded-full border px-1.5 py-0.5 text-[10px] hover:bg-muted"
                >
                  {link.kind}: {link.id}
                </button>
              ))}
            </div>
          )}
          {devMode && entry.raw !== undefined ? (
            <details className="mt-1">
              <summary className="cursor-pointer text-muted-foreground">
                Developer: raw
              </summary>
              <pre className="mt-1 max-h-32 overflow-auto text-[11px]">
                {entry.raw}
              </pre>
            </details>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function AlertsTab({ alerts }: { alerts: readonly unknown[] }) {
  if (alerts.length === 0) {
    return <p className="text-xs text-muted-foreground">No alerts.</p>;
  }
  return (
    <ul className="space-y-1 text-xs">
      {alerts.slice(0, 10).map((alert, index) => (
        <li
          key={`${summaryOf(alert)}-${index}`}
          className="rounded border px-2 py-1"
        >
          {summaryOf(alert)}
        </li>
      ))}
    </ul>
  );
}

function DeadlinesTab({ deadlines }: { deadlines: readonly unknown[] }) {
  if (deadlines.length === 0) {
    return <p className="text-xs text-muted-foreground">No deadlines.</p>;
  }
  return (
    <ul className="space-y-1 text-xs">
      {deadlines.slice(0, 10).map((deadline, index) => {
        const record = asRecord(deadline);
        const kind = record['kind'];
        const days = record['daysUntil'];
        const amount = record['amountCents'];
        return (
          <li
            key={`${String(kind)}-${index}`}
            className="rounded border px-2 py-1"
          >
            {titleCase(String(kind ?? 'deadline'))}
            {typeof days === 'number' ? ` · in ${days}d` : ''}
            {typeof amount === 'number' ? ` · ${money(amount)}` : ''}
          </li>
        );
      })}
    </ul>
  );
}
