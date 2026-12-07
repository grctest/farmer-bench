import { useEffect, useState } from 'react';
import { api } from '@/api/client';
import type { RunDetail } from '@/api/types.ts';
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
import {
  parseCompareQuery,
  serializeCompareQuery,
} from '@/lib/route-query';

export function CompareScreen() {
  const [left, setLeft] = useState('');
  const [right, setRight] = useState('');
  const [leftRun, setLeftRun] = useState<RunDetail | undefined>(undefined);
  const [rightRun, setRightRun] = useState<RunDetail | undefined>(undefined);
  const [error, setError] = useState<unknown>(undefined);

  useEffect(() => {
    const query = parseCompareQuery(window.location.search);
    setLeft(query.left ?? '');
    setRight(query.right ?? '');
  }, []);

  const compare = () => {
    setError(undefined);
    window.history.pushState(
      null,
      '',
      `/compare?${serializeCompareQuery({ left, right })}`,
    );
    void Promise.all([api.getRun(left), api.getRun(right)])
      .then(([leftDetail, rightDetail]) => {
        setLeftRun(leftDetail);
        setRightRun(rightDetail);
      })
      .catch(setError);
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Compare</h1>
        <p className="text-sm text-muted-foreground">
          Two runs side by side. No combined rank is computed.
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
          <label className="text-sm">
            <span className="mb-1 block text-muted-foreground">Left</span>
            <Input
              className="w-72 font-mono text-xs"
              value={left}
              onChange={(event) => setLeft(event.target.value)}
            />
          </label>
          <label className="text-sm">
            <span className="mb-1 block text-muted-foreground">Right</span>
            <Input
              className="w-72 font-mono text-xs"
              value={right}
              onChange={(event) => setRight(event.target.value)}
            />
          </label>
          <Button
            onClick={compare}
            disabled={left.trim() === '' || right.trim() === ''}
          >
            Compare
          </Button>
          {error === undefined ? null : (
            <p className="text-sm text-destructive">
              {error instanceof Error ? error.message : String(error)}
            </p>
          )}
        </CardContent>
      </Card>

      {leftRun === undefined || rightRun === undefined ? null : (
        <div className="grid gap-4 md:grid-cols-2">
          {[
            { label: 'Left', run: leftRun },
            { label: 'Right', run: rightRun },
          ].map(({ label, run }) => {
            const human = run.item.provider === 'human';
            return (
              <Card key={label}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    {label}
                    <Badge variant={human ? 'secondary' : 'outline'}>
                      {human ? 'human evidence' : 'AI evidence'}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">
                    {run.item.runId}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <Row label="Provider" value={run.item.provider} />
                  <Row label="Model" value={run.item.modelKey} />
                  <Row label="Season" value={run.item.seasonId ?? '—'} />
                  <Row label="Outcome" value={run.item.outcome ?? 'running'} />
                  <Row
                    label="Terminal NAV"
                    value={money(run.score?.terminal['total'])}
                  />
                  <Row label="Profit" value={money(run.score?.profitCents)} />
                  <Row label="Snapshots" value={String(run.snapshotCount)} />
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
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
