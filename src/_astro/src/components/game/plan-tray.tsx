import type { PreviewResult } from '@/api/types.ts';
import { PreviewResults } from '@/components/play/preview-results';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { GamePlan } from '@/game/plan';
import { planCallCount, planPreviewTotals, planRounds } from '@/game/plan';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Plan tray]]
export function PlanTray({
  plan,
  preview,
  roundsLeft,
  busy,
  onRun,
  onPreview,
  onClear,
  onMove,
  onRemove,
}: {
  plan: GamePlan;
  preview: readonly PreviewResult[];
  roundsLeft: number | undefined;
  busy: boolean;
  onRun: () => void;
  onPreview: () => void;
  onClear: () => void;
  onMove: (id: string, direction: -1 | 1) => void;
  onRemove: (id: string) => void;
}) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Plan</CardTitle>
        <CardDescription>
          {plan.entries.length} chore{plan.entries.length === 1 ? '' : 's'} ·{' '}
          {planCallCount(plan)} calls · {planRounds(plan)} round
          {roundsLeft === undefined ? '' : ` · ${roundsLeft} left`}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {plan.entries.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Add chores to run several in one round.
          </p>
        ) : (
          <ol className="space-y-1">
            {plan.entries.map((entry, index) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center gap-2 rounded border px-2 py-1 text-sm"
              >
                <span>{entry.label}</span>
                <span className="text-xs text-muted-foreground">
                  {entry.calls.length} call{entry.calls.length === 1 ? '' : 's'}
                </span>
                {entry.detail === undefined ||
                entry.detail.length === 0 ? null : (
                  <span className="w-full text-xs text-muted-foreground">
                    {entry.detail}
                  </span>
                )}
                <div className="ml-auto flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Move ${entry.label} earlier`}
                    disabled={index === 0}
                    onClick={() => onMove(entry.id, -1)}
                  >
                    ↑
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Move ${entry.label} later`}
                    disabled={index === plan.entries.length - 1}
                    onClick={() => onMove(entry.id, 1)}
                  >
                    ↓
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    aria-label={`Remove ${entry.label}`}
                    onClick={() => onRemove(entry.id)}
                  >
                    ×
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        )}
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            disabled={busy || plan.entries.length === 0 || roundsLeft === 0}
            onClick={onRun}
          >
            Run plan
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={busy || plan.entries.length === 0}
            onClick={onPreview}
          >
            Preview plan
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={plan.entries.length === 0}
            onClick={onClear}
          >
            Clear
          </Button>
        </div>
        {(() => {
          const totals = planPreviewTotals(preview);
          if (totals === undefined) return null;
          return (
            <p className="text-xs text-muted-foreground">
              Batch preview: {totals.ok} ok
              {totals.failed > 0 ? ` · ${totals.failed} failed` : ''}
              {totals.acres === undefined ? '' : ` · ${totals.acres} acres`}
              {totals.costCents === undefined
                ? ''
                : ` · ${money(totals.costCents)} cost`}
            </p>
          );
        })()}
        {preview.length === 0 ? null : (
          <>
            <ul
              className="flex flex-wrap gap-1"
              aria-label="Plan step verdicts"
            >
              {preview.map((result, index) => (
                <li key={`${result.name}-${index}`}>
                  <Badge
                    variant={result.ok ? 'outline' : 'destructive'}
                    title={result.message}
                  >
                    {result.name} · {result.ok ? 'allowed' : 'blocked'}
                  </Badge>
                </li>
              ))}
            </ul>
            {preview.some((result) => !result.ok) ? (
              <p className="text-xs text-destructive">
                Blocked steps:{' '}
                {preview
                  .filter((result) => !result.ok)
                  .map((result) => result.name)
                  .join(', ')}
              </p>
            ) : null}
          </>
        )}
        <PreviewResults results={preview} />
      </CardContent>
    </Card>
  );
}
