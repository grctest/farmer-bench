import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '@/api/client';
import type { CompareView, RunListItem } from '@/api/types.ts';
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
import { money } from '@/lib/format';
import { parseCompareQuery, serializeCompareQuery } from '@/lib/route-query';

// @lat: [[web-client#Web client#Islands and pages#Compare screen]]
function CompareScreenInner() {
  const [left, setLeft] = useState('');
  const [right, setRight] = useState('');
  const [view, setView] = useState<CompareView | undefined>(undefined);
  const [error, setError] = useState<unknown>(undefined);
  const [loading, setLoading] = useState(false);
  const [runs, setRuns] = useState<readonly RunListItem[]>([]);

  useEffect(() => {
    let alive = true;
    api
      .listRuns({ limit: 20 })
      .then((page) => {
        if (alive) setRuns(page.items);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const query = parseCompareQuery(window.location.search);
    setLeft(query.left ?? '');
    setRight(query.right ?? '');
  }, []);

  const compare = () => {
    setError(undefined);
    setLoading(true);
    window.history.pushState(
      null,
      '',
      `/compare?${serializeCompareQuery({ left, right })}`,
    );
    api
      .compareRuns(left, right)
      .then(setView)
      .catch(setError)
      .finally(() => setLoading(false));
  };

  const last = view?.series.at(-1);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Compare</h1>
        <p className="text-sm text-muted-foreground">
          Two completed runs aligned by simulation day. No combined rank is
          computed and live cell-diff is not available. Equal NAV does not
          prove an equivalent farm: the two runs can differ in ruleset, seed,
          budget or decisions.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Select runs</CardTitle>
          <CardDescription>
            Paste a run reference from the runs table.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-2">
          <div className="text-sm">
            <span className="mb-1 block text-muted-foreground">Left</span>
            <Input
              aria-label="Left"
              className="w-72 font-mono text-xs"
              value={left}
              onChange={(event) => setLeft(event.target.value)}
            />
          </div>
          <div className="text-sm">
            <span className="mb-1 block text-muted-foreground">Right</span>
            <Input
              aria-label="Right"
              className="w-72 font-mono text-xs"
              value={right}
              onChange={(event) => setRight(event.target.value)}
            />
          </div>
          {runs.length === 0 ? null : (
            <div className="flex flex-wrap gap-2 text-sm">
              <label>
                <span className="mb-1 block text-muted-foreground">
                  Pick left run
                </span>
                <select
                  aria-label="Pick the left run"
                  className="rounded border bg-background px-2 py-1 text-xs"
                  value={left}
                  onChange={(event) => setLeft(event.target.value)}
                >
                  <option value="">Choose a run…</option>
                  {runs.map((run) => (
                    <option key={run.runRef} value={run.runRef}>
                      {run.provider}/{run.modelKey} · {run.runRef}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className="mb-1 block text-muted-foreground">
                  Pick right run
                </span>
                <select
                  aria-label="Pick the right run"
                  className="rounded border bg-background px-2 py-1 text-xs"
                  value={right}
                  onChange={(event) => setRight(event.target.value)}
                >
                  <option value="">Choose a run…</option>
                  {runs.map((run) => (
                    <option key={run.runRef} value={run.runRef}>
                      {run.provider}/{run.modelKey} · {run.runRef}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}
          <Button
            onClick={compare}
            disabled={loading || left.trim() === '' || right.trim() === ''}
          >
            {loading ? 'Comparing…' : 'Compare'}
          </Button>
          {error === undefined ? null : (
            <p role="alert" className="text-sm text-destructive">
              {error instanceof Error ? error.message : String(error)}
            </p>
          )}
        </CardContent>
      </Card>

      {view === undefined ? null : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            <SideCard
              label="Left"
              header={view.left}
              point={last}
              side="left"
            />
            <SideCard
              label="Right"
              header={view.right}
              point={last}
              side="right"
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle>NAV by day</CardTitle>
              <CardDescription>
                {view.sameSeed === null
                  ? 'Seed commitment unknown'
                  : view.sameSeed
                    ? 'Seed commitment matches'
                    : 'Different seeds; comparison is descriptive only'}
                {view.left.truncated || view.right.truncated
                  ? ' · frame series truncated'
                  : ''}
                {view.sameRuleset === false
                  ? ' · mixed rulesets'
                  : view.sameRuleset === true
                    ? ' · same ruleset'
                    : ''}
              </CardDescription>
            </CardHeader>
            {view.sameRuleset === false ? (
              <p
                role="alert"
                className="mx-6 mb-2 rounded border border-warning/50 bg-warning/10 p-2 text-xs"
              >
                These runs were played under different rulesets (
                {view.left.rulesetId ?? 'unknown'} vs{' '}
                {view.right.rulesetId ?? 'unknown'}). The chart is descriptive
                only; NAV and cash are not comparable as a ranking.
              </p>
            ) : null}
            {view.left.catalogHash === undefined ||
            view.right.catalogHash === undefined ? null : (
              <p className="mx-6 mb-2 text-xs text-muted-foreground">
                Catalog hashes{' '}
                {view.left.catalogHash === view.right.catalogHash
                  ? 'match'
                  : 'differ'}{' '}
                · {view.left.catalogHash.slice(0, 12)} vs{' '}
                {view.right.catalogHash.slice(0, 12)}
              </p>
            )}
            <CardContent className="overflow-x-auto">
              <LineChart
                width={760}
                height={300}
                data={view.series}
                margin={{ top: 8, right: 16, bottom: 8, left: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="day" tickLine={false} />
                <YAxis
                  tickFormatter={(value: number) => money(value)}
                  width={90}
                />
                <Tooltip
                  formatter={(value) => money(Number(value))}
                  labelFormatter={(day) => `Day ${String(day)}`}
                />
                <Line
                  type="monotone"
                  dataKey="leftNavCents"
                  name="Left NAV"
                  dot={false}
                  stroke="currentColor"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="rightNavCents"
                  name="Right NAV"
                  dot={false}
                  stroke="#16a34a"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="leftCashCents"
                  name="Left cash"
                  dot={false}
                  stroke="currentColor"
                  strokeDasharray="4 4"
                />
                <Line
                  type="monotone"
                  dataKey="rightCashCents"
                  name="Right cash"
                  dot={false}
                  stroke="#16a34a"
                  strokeDasharray="4 4"
                />
              </LineChart>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

export function SideCard({
  label,
  header,
  point,
  side,
}: {
  label: string;
  header: CompareView['left'];
  point: CompareView['series'][number] | undefined;
  side: 'left' | 'right';
}) {
  const nav = side === 'left' ? point?.leftNavCents : point?.rightNavCents;
  const cash = side === 'left' ? point?.leftCashCents : point?.rightCashCents;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {label}
          <Badge
            variant={header.autonomy === 'human' ? 'secondary' : 'outline'}
          >
            {header.autonomy === 'human' ? 'human evidence' : 'AI evidence'}
          </Badge>
        </CardTitle>
        <CardDescription className="font-mono text-xs">
          {header.runId}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2 text-sm">
        <Row label="Provider" value={header.provider} />
        <Row label="Model" value={header.modelKey} />
        <Row label="Ruleset" value={header.rulesetId ?? 'not reported'} />
        <Row label="Seed" value={header.seed ?? 'not reported'} />
        <Row
          label="Days"
          value={header.days === undefined ? 'not reported' : String(header.days)}
        />
        <Row
          label="Catalog pin"
          value={
            header.catalogHash === undefined
              ? 'not reported'
              : header.catalogHash.slice(0, 12)
          }
        />
        <Row label="Latest day" value={String(point?.day ?? '—')} />
        <Row label="Latest NAV" value={money(nav)} />
        <Row label="Latest cash" value={money(cash)} />
      </CardContent>
    </Card>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="break-all text-right font-mono text-xs">{value}</span>
    </div>
  );
}

export const CompareScreen = withErrorBoundary(CompareScreenInner, 'Compare');
