import { useEffect, useState } from 'react';
import { useVirtualizer } from 'react-window';
import { api } from '@/api/client';
import { $runs, type RunsFilter, runsFilter } from '@/api/queries';
import type { RunsPage } from '@/api/types.ts';
import { withErrorBoundary } from '@/components/common/error-boundary';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useResource } from '@/hooks/use-resource';
import { useStore } from '@/hooks/use-store';
import { money, shortTime } from '@/lib/format';
import {
  parseRunQuery,
  type RunQuery,
  serializeRunQuery,
} from '@/lib/route-query';
import { RunDetail } from './RunDetail';

// @lat: [[web-client#Web client#Islands and pages#Runs list screen]]
function setQuery(query: RunQuery): void {
  window.history.pushState(null, '', `/runs?${serializeRunQuery(query)}`);
}

/**
 * The season leaderboard the API already serves. It is fetched only when the
 * player asks for a season, so typing in the filter never fires a request per
 * keystroke, and every number keeps its published basis.
 */
function SeasonLeaderboard({ seasonId }: { seasonId: string }) {
  const board = useResource(
    () => api.getSeasonLeaderboard(seasonId),
    [seasonId],
  );
  if (board.loading) {
    return (
      <p className="text-sm text-muted-foreground">
        Loading the season leaderboard…
      </p>
    );
  }
  if (board.error !== undefined) {
    return (
      <p className="text-sm text-destructive">
        {board.error instanceof Error
          ? board.error.message
          : String(board.error)}
      </p>
    );
  }
  const view = board.data;
  if (view === undefined) return null;
  return (
    <section aria-label="Season leaderboard" className="rounded-lg border">
      <header className="flex flex-wrap items-baseline justify-between gap-2 border-b px-3 py-2">
        <h2 className="text-sm font-semibold">Season leaderboard</h2>
        <span className="text-xs text-muted-foreground">
          {view.seasonId}
          {view.minimumRankedSamples === undefined
            ? ''
            : ` · V10 floor ${view.minimumRankedSamples} ranked attempts`}
          {view.basis === undefined ? '' : ` · ${view.basis}`}
        </span>
      </header>
      {!view.available ? (
        <p className="px-3 py-2 text-sm text-muted-foreground">
          {view.reason ?? 'This season has no leaderboard yet.'}
        </p>
      ) : view.entries.length === 0 ? (
        <p className="px-3 py-2 text-sm text-muted-foreground">
          No ranked runs in this season yet.
        </p>
      ) : (
        <table className="w-full text-sm">
          <caption className="sr-only">
            Ranked runs for season {view.seasonId}
          </caption>
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-3 py-1.5">Rank</th>
              <th className="px-3 py-1.5">Provider / model</th>
              <th className="px-3 py-1.5 text-right">Runs</th>
              <th className="px-3 py-1.5 text-right">Median NAV</th>
              <th className="px-3 py-1.5 text-right">Range</th>
            </tr>
          </thead>
          <tbody>
            {view.entries.map((entry) => (
              <tr
                key={`${entry.provider}/${entry.modelKey}`}
                className="border-t"
              >
                <td className="px-3 py-1.5 tabular-nums">{entry.rank}</td>
                <td className="px-3 py-1.5">
                  {entry.provider}/{entry.modelKey}
                  {entry.smallSample ? (
                    <span className="ml-1 text-xs text-warning">
                      small sample
                    </span>
                  ) : null}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {entry.runCount}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(entry.medianTerminalNavCents)}
                </td>
                <td className="px-3 py-1.5 text-right tabular-nums">
                  {money(entry.minTerminalNavCents)}-
                  {money(entry.maxTerminalNavCents)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

const RUN_ROW_HEIGHT = 41;
const RUNS_VIEWPORT = 420;

type RunRow = RunsPage['items'][number];

/**
 * The runs table keeps its real `<table>` semantics and column layout; only
 * the body rows are windowed, with spacer rows standing in for the rows above
 * and below the viewport (react-window's headless virtualizer).
 */
function RunsTable({
  runs,
  loading,
  onOpen,
}: {
  runs: readonly RunRow[];
  loading: boolean;
  onOpen: (runRef: string) => void;
}) {
  const [scrollElement, setScrollElement] = useState<HTMLDivElement | null>(
    null,
  );
  const virtualizer = useVirtualizer({
    count: runs.length,
    element: scrollElement,
    itemSize: RUN_ROW_HEIGHT,
    defaultSize: RUNS_VIEWPORT,
    overscanCount: 5,
  });
  const items = virtualizer.items;
  const first = items[0];
  const last = items[items.length - 1];
  const top = first?.offset ?? 0;
  const bottom =
    last === undefined
      ? 0
      : Math.max(0, virtualizer.totalSize - (last.offset + last.size));
  return (
    <div
      ref={setScrollElement}
      className="max-h-[420px] overflow-auto rounded-lg border"
      style={{ scrollPaddingTop: 38 }}
    >
      <table className="w-full text-sm" aria-rowcount={runs.length + 1}>
        <caption className="sr-only">Persisted runs</caption>
        <thead className="sticky top-0 z-10 bg-muted/40 text-left text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-3 py-2">Run</th>
            <th className="px-3 py-2">Provider / model</th>
            <th className="px-3 py-2">Season</th>
            <th className="px-3 py-2">Mode</th>
            <th className="px-3 py-2">Autonomy</th>
            <th className="px-3 py-2">Seed</th>
            <th className="px-3 py-2">Outcome</th>
            <th className="px-3 py-2">Failure class</th>
            <th className="px-3 py-2">Board</th>
            <th className="px-3 py-2 text-right">NAV</th>
            <th className="px-3 py-2 text-right">Profit</th>
            <th className="px-3 py-2">Created</th>
            <th className="px-3 py-2">Artifacts</th>
          </tr>
        </thead>
        <tbody>
          {top > 0 ? (
            <tr>
              <td
                colSpan={13}
                aria-hidden="true"
                style={{ height: top, padding: 0, border: 0 }}
              />
            </tr>
          ) : null}
          {items.map((item) => {
            const run = runs[item.index];
            if (run === undefined) return null;
            return (
              <tr
                key={run.runRef}
                data-index={item.index}
                aria-rowindex={item.index + 2}
                className="cursor-pointer border-t hover:bg-muted/40"
                onClick={() => onOpen(run.runRef)}
              >
                <td className="px-3 py-2 font-mono text-xs">
                  <button
                    type="button"
                    className="underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground"
                    onFocus={() =>
                      virtualizer.scrollToIndex({ index: item.index })
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen(run.runRef);
                    }}
                  >
                    {run.runId}
                  </button>
                </td>
                <td className="px-3 py-2">
                  {run.provider}/{run.modelKey}
                </td>
                <td className="px-3 py-2 font-mono text-xs">
                  {run.seasonId ?? '—'}
                </td>
                <td className="px-3 py-2 font-mono text-xs">
                  {run.mode ?? '—'}
                </td>
                <td className="px-3 py-2">{run.autonomy ?? '—'}</td>
                <td className="px-3 py-2 font-mono text-xs">
                  {run.seed ?? '—'}
                </td>
                <td className="px-3 py-2">{run.outcome ?? 'running'}</td>
                <td className="px-3 py-2">
                  {run.failureClass ??
                    (run.status === 'failed' ? 'not recorded' : '—')}
                </td>
                <td className="px-3 py-2">
                  {run.boardEligible === undefined
                    ? '—'
                    : run.boardEligible
                      ? 'eligible'
                      : 'excluded'}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {money(run.navCents)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {run.profitable === undefined
                    ? '—'
                    : run.profitable
                      ? 'yes'
                      : 'no'}
                </td>
                <td className="px-3 py-2 text-muted-foreground">
                  {shortTime(run.createdAt)}
                </td>
                <td className="px-3 py-2">
                  <div className="flex gap-1">
                    {run.hasManifest ? (
                      <Badge variant="outline">manifest</Badge>
                    ) : null}
                    {run.hasArchive ? (
                      <Badge variant="outline">archive</Badge>
                    ) : null}
                    {run.hasResultCard ? (
                      <Badge variant="outline">card</Badge>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
          {bottom > 0 ? (
            <tr>
              <td
                colSpan={13}
                aria-hidden="true"
                style={{ height: bottom, padding: 0, border: 0 }}
              />
            </tr>
          ) : null}
          {runs.length === 0 ? (
            <tr>
              <td
                colSpan={13}
                className="px-3 py-10 text-center text-sm text-muted-foreground"
              >
                {loading ? 'Loading runs…' : 'No runs match these filters.'}
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}

function RunsScreenInner() {
  const [query, setLocalQuery] = useState<RunQuery>({});
  const [boardSeason, setBoardSeason] = useState<string | undefined>();
  const filter = useStore(runsFilter);
  const runs = useStore($runs);

  useEffect(() => {
    const sync = () => {
      const parsed = parseRunQuery(window.location.search);
      setLocalQuery(parsed);
      if (parsed.season !== undefined) {
        runsFilter.set({
          ...runsFilter.get(),
          seasonId: parsed.season,
          offset: 0,
        });
      }
    };
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  if (query.run !== undefined) {
    return (
      <RunDetail
        runRef={query.run}
        tab={query.tab ?? 'summary'}
        onTab={(tab) => {
          const next = { run: query.run, tab };
          setQuery(next);
          setLocalQuery(next);
        }}
        onBack={() => {
          const next =
            query.season === undefined ? {} : { season: query.season };
          setQuery(next);
          setLocalQuery(next);
        }}
      />
    );
  }

  const openRun = (runRef: string) => {
    const next = { run: runRef, tab: 'summary' as const };
    setQuery(next);
    setLocalQuery(next);
  };

  const update = (patch: Partial<RunsFilter>) => {
    runsFilter.set({ ...filter, ...patch, offset: patch.offset ?? 0 });
  };

  const page = Math.floor(filter.offset / filter.limit) + 1;
  const pages = Math.max(1, Math.ceil((runs.data?.total ?? 0) / filter.limit));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Runs</h1>
          <p className="text-sm text-muted-foreground">
            Persisted attempts in the configured data directory.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            className="w-40"
            placeholder="Provider"
            value={filter.provider}
            onChange={(event) => update({ provider: event.target.value })}
          />
          <Input
            className="w-40"
            placeholder="Outcome"
            value={filter.outcome}
            onChange={(event) => update({ outcome: event.target.value })}
          />
          <Input
            className="w-48"
            placeholder="Season id"
            value={filter.seasonId}
            onChange={(event) => update({ seasonId: event.target.value })}
          />
          <Button
            size="sm"
            variant="outline"
            disabled={filter.seasonId === ''}
            onClick={() => setBoardSeason(filter.seasonId)}
          >
            Leaderboard
          </Button>
        </div>
      </div>

      {runs.error !== undefined ? (
        <p className="text-sm text-destructive">
          {runs.error instanceof Error
            ? runs.error.message
            : String(runs.error)}
        </p>
      ) : null}

      <RunsTable
        runs={runs.data?.items ?? []}
        loading={runs.loading}
        onOpen={openRun}
      />

      {boardSeason === undefined ? null : (
        <SeasonLeaderboard seasonId={boardSeason} />
      )}

      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">
          {runs.data?.total ?? 0} runs · page {page} of {pages}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={filter.offset === 0}
            onClick={() =>
              update({ offset: Math.max(0, filter.offset - filter.limit) })
            }
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pages}
            onClick={() => update({ offset: filter.offset + filter.limit })}
          >
            Next
          </Button>
        </div>
      </div>
    </div>
  );
}

export const RunsScreen = withErrorBoundary(RunsScreenInner, 'Runs');
