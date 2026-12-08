import { useEffect, useState } from 'react';
import { api } from '@/api/client';
import { $seasonDetail, $seasons, selectedSeasonId } from '@/api/queries';
import type { LeaderboardView, SeasonProgressEventView } from '@/api/types.ts';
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
import { useEventStream } from '@/hooks/use-event-stream';
import { useResource } from '@/hooks/use-resource';
import { useStore } from '@/hooks/use-store';
import { money, shortTime } from '@/lib/format';
import {
  parseSeasonQuery,
  type SeasonQuery,
  type SeasonTab,
  serializeSeasonQuery,
} from '@/lib/route-query';

const TABS: readonly SeasonTab[] = ['summary', 'leaderboard', 'progress'];

function SeasonsScreenInner() {
  const [query, setLocalQuery] = useState<SeasonQuery>({});
  const seasons = useStore($seasons);
  const detail = useStore($seasonDetail);

  useEffect(() => {
    const sync = () => setLocalQuery(parseSeasonQuery(window.location.search));
    sync();
    window.addEventListener('popstate', sync);
    return () => window.removeEventListener('popstate', sync);
  }, []);

  useEffect(() => {
    selectedSeasonId.set(query.season);
  }, [query.season]);

  const go = (next: SeasonQuery) => {
    window.history.pushState(
      null,
      '',
      `/seasons?${serializeSeasonQuery(next)}`,
    );
    setLocalQuery(next);
  };

  if (query.season !== undefined) {
    const seasonId = query.season;
    const tab = query.tab ?? 'summary';
    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="outline" size="sm" onClick={() => go({})}>
            Back to seasons
          </Button>
          <h1 className="font-mono text-sm">{seasonId}</h1>
          {detail.data === undefined ? null : (
            <>
              <Badge variant="outline">{detail.data.attempts} attempts</Badge>
              <Badge variant="outline">{detail.data.rankable} rankable</Badge>
              {detail.data.failures > 0 ? (
                <Badge variant="destructive">
                  {detail.data.failures} excluded
                </Badge>
              ) : null}
              <Badge variant="secondary">{detail.data.sealStatus}</Badge>
            </>
          )}
        </div>
        <div className="flex flex-wrap gap-1 border-b">
          {TABS.map((entry) => (
            <button
              key={entry}
              type="button"
              onClick={() => go({ season: seasonId, tab: entry })}
              className={`-mb-px border-b-2 px-3 py-2 text-sm capitalize ${
                entry === tab
                  ? 'border-foreground font-medium'
                  : 'border-transparent text-muted-foreground hover:text-foreground'
              }`}
            >
              {entry}
            </button>
          ))}
        </div>
        {detail.data === undefined ? (
          detail.error === undefined ? (
            <p className="text-sm text-muted-foreground">Loading season…</p>
          ) : (
            <p role="alert" className="text-sm text-destructive">
              {detail.error instanceof Error
                ? detail.error.message
                : String(detail.error)}
            </p>
          )
        ) : tab === 'summary' ? (
          <SeasonSummary />
        ) : tab === 'leaderboard' ? (
          <SeasonLeaderboard seasonId={seasonId} />
        ) : (
          <SeasonProgress seasonId={seasonId} />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Seasons</h1>
        <p className="text-sm text-muted-foreground">
          Manifests under the configured data directory.
        </p>
      </div>
      {seasons.error !== undefined ? (
        <p role="alert" className="text-sm text-destructive">
          {seasons.error instanceof Error
            ? seasons.error.message
            : String(seasons.error)}
        </p>
      ) : null}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {(seasons.data?.items ?? []).map((season) => (
          <button
            key={season.seasonId}
            type="button"
            onClick={() => go({ season: season.seasonId, tab: 'summary' })}
            className="rounded-lg border p-4 text-left transition-colors hover:bg-muted/40"
          >
            <div className="font-mono text-sm">{season.seasonId}</div>
            <div className="mt-2 flex flex-wrap gap-1">
              <Badge variant="outline">{season.attempts} attempts</Badge>
              <Badge variant="outline">{season.rankable} rankable</Badge>
              {season.failures > 0 ? (
                <Badge variant="destructive">{season.failures} excluded</Badge>
              ) : null}
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {season.models.join(', ') || 'no models'} ·{' '}
              {shortTime(season.generatedAt)}
            </div>
          </button>
        ))}
        {seasons.data?.items.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {seasons.loading ? 'Loading seasons…' : 'No seasons yet.'}
          </p>
        ) : null}
      </div>
    </div>
  );
}

function SeasonSummary() {
  const detail = useStore($seasonDetail);
  if (detail.data === undefined) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>Attempts</CardTitle>
        <CardDescription>
          Per-attempt evidence. Seeds and archive paths are not exposed.
        </CardDescription>
      </CardHeader>
      <CardContent className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase text-muted-foreground">
            <tr>
              <th className="py-2">Run</th>
              <th>Provider / model</th>
              <th>Outcome</th>
              <th>Failure</th>
              <th className="text-right">NAV</th>
              <th>Basis</th>
              <th>Days</th>
              <th>Ranked</th>
            </tr>
          </thead>
          <tbody>
            {detail.data.attemptsList.map((attempt) => (
              <tr key={attempt.runId} className="border-t">
                <td className="py-2 font-mono text-xs">{attempt.runId}</td>
                <td>
                  {attempt.provider}/{attempt.modelKey}
                </td>
                <td>{attempt.outcome}</td>
                <td>{attempt.failureClass ?? '—'}</td>
                <td className="text-right tabular-nums">
                  {money(attempt.navCents)}
                </td>
                <td>{attempt.navBasis}</td>
                <td>{attempt.simulatedDays ?? '—'}</td>
                <td>
                  {attempt.excludedFromRanking ? (
                    <Badge variant="destructive">excluded</Badge>
                  ) : (
                    <Badge variant="outline">rankable</Badge>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </CardContent>
    </Card>
  );
}

function SeasonLeaderboard({ seasonId }: { seasonId: string }) {
  const board = useResource<LeaderboardView>(
    () => api.getSeasonLeaderboard(seasonId),
    [seasonId],
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle>Leaderboard</CardTitle>
        <CardDescription>
          Median terminal NAV per model. Small samples are labelled.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3">
        {board.loading ? (
          <p className="text-sm text-muted-foreground">Loading board…</p>
        ) : board.error !== undefined ? (
          <p role="alert" className="text-sm text-destructive">
            {board.error instanceof Error
              ? board.error.message
              : String(board.error)}
          </p>
        ) : board.data === undefined ? null : board.data.available === false ? (
          <p className="text-sm text-muted-foreground">
            {board.data.reason ?? 'No ranked attempts.'}
          </p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2">Rank</th>
                <th>Model</th>
                <th className="text-right">Runs</th>
                <th className="text-right">Median NAV</th>
                <th className="text-right">Min</th>
                <th className="text-right">Max</th>
                <th>Flags</th>
              </tr>
            </thead>
            <tbody>
              {board.data.entries.map((entry) => (
                <tr
                  key={`${entry.provider}/${entry.modelKey}`}
                  className="border-t"
                >
                  <td className="py-2 tabular-nums">{entry.rank}</td>
                  <td>
                    {entry.provider}/{entry.modelKey}
                  </td>
                  <td className="text-right tabular-nums">{entry.runCount}</td>
                  <td className="text-right tabular-nums">
                    {money(entry.medianTerminalNavCents)}
                  </td>
                  <td className="text-right tabular-nums">
                    {money(entry.minTerminalNavCents)}
                  </td>
                  <td className="text-right tabular-nums">
                    {money(entry.maxTerminalNavCents)}
                  </td>
                  <td>
                    {entry.smallSample ? (
                      <Badge variant="destructive">small sample</Badge>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardContent>
    </Card>
  );
}

function SeasonProgress({ seasonId }: { seasonId: string }) {
  const [events, setEvents] = useState<SeasonProgressEventView[]>([]);
  const initial = useResource(
    () => api.getSeasonProgress(seasonId),
    [seasonId],
  );
  const stream = useEventStream({
    url: `/api/seasons/${encodeURIComponent(seasonId)}/progress/stream`,
    events: ['progress'],
    onEvent: (_event, data) => {
      const view = data as SeasonProgressEventView;
      setEvents((current) => [...current, view]);
    },
  });
  useEffect(() => {
    if (initial.data !== undefined) setEvents(initial.data.events);
  }, [initial.data]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Progress</CardTitle>
        <CardDescription>
          Append-only journal · stream {stream.status}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {initial.loading && events.length === 0 ? (
          <p className="text-sm text-muted-foreground">Loading progress…</p>
        ) : events.length === 0 ? (
          <p className="text-sm text-muted-foreground">No progress events.</p>
        ) : (
          <ol className="space-y-2 text-sm">
            {events.map((event, index) => (
              <li
                key={`${event.runId}-${event.at}-${index}`}
                className="flex flex-wrap items-center gap-2 border-b pb-2 last:border-b-0"
              >
                <Badge
                  variant={
                    event.status === 'failed'
                      ? 'destructive'
                      : event.status === 'completed'
                        ? 'secondary'
                        : 'outline'
                  }
                >
                  {event.status}
                </Badge>
                <span className="font-mono text-xs">{event.runId}</span>
                <span className="text-muted-foreground">
                  {event.provider}/{event.modelKey ?? '?'}
                </span>
                {event.failureClass === undefined ||
                event.failureClass === null ? null : (
                  <Badge variant="destructive">{event.failureClass}</Badge>
                )}
                <span className="text-xs text-muted-foreground">
                  {shortTime(event.at)}
                </span>
                {event.message === undefined ? null : (
                  <span className="text-xs">{event.message}</span>
                )}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}

export const SeasonsScreen = withErrorBoundary(SeasonsScreenInner, 'Seasons');
