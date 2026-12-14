import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import type {
  RecapRow,
  SeasonRecap as SeasonRecapData,
} from '@/game/season-recap';
import { useFocusTrap } from '@/hooks/use-focus-trap';

const SECTION_HEADING =
  'text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

function RecapRowView({ row }: { row: RecapRow }) {
  const reported = row.state !== 'not reported' && row.value !== undefined;
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="min-w-0">
        <span className="font-medium">{row.label}</span>
        {row.state === 'estimated' ? (
          <span className="ml-1 rounded border px-1 text-[10px] uppercase tracking-wide text-muted-foreground">
            estimated
          </span>
        ) : null}
      </dt>
      <dd className="shrink-0 text-right tabular-nums">
        {reported ? (
          row.value
        ) : (
          <span className="text-muted-foreground">not reported</span>
        )}
        {row.detail === undefined ? null : (
          <span className="block text-[10px] font-normal text-muted-foreground">
            {row.detail}
          </span>
        )}
      </dd>
    </div>
  );
}

function Rows({ rows }: { rows: readonly RecapRow[] }) {
  return (
    <dl className="mt-1 space-y-0.5">
      {rows.map((row, index) => (
        <RecapRowView key={`${row.label}-${index}`} row={row} />
      ))}
    </dl>
  );
}

export function SeasonRecap({
  recap,
  title,
  onDismiss,
  onNewSeason,
}: {
  recap: SeasonRecapData;
  /** Cosmetic rank earned from milestones. */
  title?: string;
  onDismiss: () => void;
  onNewSeason: () => void;
}) {
  const dialogRef = useFocusTrap<HTMLDivElement>(true);
  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onDismiss]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="season-recap-heading"
        className="fb-rise max-h-[90vh] w-full max-w-2xl overflow-auto rounded-xl border bg-background p-5 shadow-xl"
      >
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          Season complete
        </p>
        <h2 id="season-recap-heading" className="mt-1 text-xl font-semibold">
          Season recap
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Settled cash, engine marks and the decisions that shaped the year.
        </p>
        {title === undefined ? null : (
          <p className="mt-2 inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/5 px-3 py-1 text-sm">
            <span aria-hidden="true">★</span> You finish the season as{' '}
            <span className="font-semibold">{title}</span>
          </p>
        )}

        <section aria-labelledby="season-recap-summary" className="mt-4">
          <h3 id="season-recap-summary" className={SECTION_HEADING}>
            Summary
          </h3>
          <Rows
            rows={[
              recap.summary.daysPlayed,
              recap.summary.yearIndex,
              recap.summary.finalPhase,
              recap.summary.roundsUsed,
            ]}
          />
        </section>

        <section aria-labelledby="season-recap-weather" className="mt-4">
          <h3 id="season-recap-weather" className={SECTION_HEADING}>
            Weather and environment
          </h3>
          <Rows rows={recap.weather} />
        </section>

        <section aria-labelledby="season-recap-inputs" className="mt-4">
          <h3 id="season-recap-inputs" className={SECTION_HEADING}>
            Inputs and water
          </h3>
          <Rows rows={recap.inputs} />
        </section>

        <section aria-labelledby="season-recap-spatial" className="mt-4">
          <h3 id="season-recap-spatial" className={SECTION_HEADING}>
            Spatial evidence
          </h3>
          <p className="text-xs text-muted-foreground">
            Pass, fail or unavailable - a missing value is not a pass.
          </p>
          <Rows rows={recap.spatial} />
        </section>

        <section aria-labelledby="season-recap-settled" className="mt-4">
          <h3 id="season-recap-settled" className={SECTION_HEADING}>
            Money · settled
          </h3>
          <Rows rows={recap.money.settled} />
        </section>

        <section aria-labelledby="season-recap-estimated" className="mt-4">
          <h3 id="season-recap-estimated" className={SECTION_HEADING}>
            Money · estimated
          </h3>
          <p className="text-xs text-muted-foreground">
            Projections from the engine's year-end marks. They are not cash.
          </p>
          <Rows rows={recap.money.estimated} />
        </section>

        <section aria-labelledby="season-recap-score" className="mt-4">
          <h3 id="season-recap-score" className={SECTION_HEADING}>
            Score
          </h3>
          <Rows rows={[recap.score.total]} />
          <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Rank components
          </p>
          <Rows rows={recap.score.components} />
          <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Gates
          </p>
          <Rows rows={recap.score.gates} />
        </section>

        <section aria-labelledby="season-recap-decisions" className="mt-4">
          <h3 id="season-recap-decisions" className={SECTION_HEADING}>
            Decisions
          </h3>
          <Rows rows={recap.decisions.categories} />
          <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Top failure codes
          </p>
          <Rows rows={recap.decisions.failures} />
        </section>

        <section aria-labelledby="season-recap-next" className="mt-4">
          <h3 id="season-recap-next" className={SECTION_HEADING}>
            Next
          </h3>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm">
            {recap.next.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ul>
        </section>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button size="sm" variant="outline" onClick={onDismiss}>
            Close
          </Button>
          <Button size="sm" onClick={onNewSeason}>
            Start a new season
          </Button>
        </div>
      </div>
    </div>
  );
}
