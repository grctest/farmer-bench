import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { asRecord } from '@/game/format';
import { questLadder } from '@/game/learnability';
import {
  DAY_PHASES,
  phaseGlyph,
  phaseGradient,
  seasonLabel,
} from '@/game/phase-style';
import { powerSeamReadout } from '@/game/power-plan';
import type { GameObjective } from '@/game/tutorial';
import { buildFarmView, farmHeaderLines } from '@/game/view-model';
import { money, shortHash } from '@/lib/format';
import { CashReadout } from './cash-readout';
import { dayClockState } from './day-clock';
import { SeasonJourney } from './season-journey';
import { WeatherStrip } from './weather-strip';

// @lat: [[web-client#Web client#Components#HUD and quests]]
/** Four-segment phase strip: where the day is, and how many actions remain. */
function PhaseStrip({
  phase,
  roundsLeft,
}: {
  phase: string;
  roundsLeft?: number;
}) {
  return (
    <div className="mt-1 flex items-center gap-1" aria-label="Day phases">
      {DAY_PHASES.map((entry) => {
        const current = entry === phase;
        return (
          <span
            key={entry}
            aria-current={current ? 'step' : undefined}
            className={`flex-1 rounded bg-gradient-to-r px-1.5 py-0.5 text-center text-[10px] uppercase tracking-wide ${phaseGradient(
              entry,
            )} ${current ? 'font-semibold ring-1 ring-foreground/40' : 'opacity-60'}`}
          >
            {entry}
          </span>
        );
      })}
      {roundsLeft === undefined ? null : (
        <span
          className={`shrink-0 text-[10px] tabular-nums ${
            roundsLeft <= 2
              ? 'font-semibold text-warning'
              : 'text-muted-foreground'
          }`}
        >
          {roundsLeft} left
        </span>
      )}
    </div>
  );
}

/**
 * Round pips: one dot per action left in the phase, draining as the player
 * works. The exact count stays in the text and aria-label, so colour is never
 * the only carrier of meaning.
 */
export function RoundPips({ left, max }: { left: number; max?: number }) {
  const total = Math.max(1, max ?? left, left);
  const shown = Math.min(total, 24);
  const filled = Math.round((left / total) * shown);
  const low = left <= 2;
  return (
    <div
      role="img"
      aria-label={`${left} of ${total} actions left this phase`}
      className="flex items-center gap-1"
    >
      <span className="flex items-center gap-0.5" aria-hidden="true">
        {Array.from({ length: shown }, (_, index) => (
          <span
            key={index}
            className={`fb-pip inline-block size-2 rounded-full ${
              index < filled
                ? low
                  ? 'bg-warning'
                  : 'bg-primary'
                : 'border border-muted-foreground/40'
            }`}
          />
        ))}
      </span>
      <span
        className={`ml-1 text-xs tabular-nums ${
          low ? 'font-semibold text-warning' : 'text-muted-foreground'
        }`}
      >
        {left}/{total}
      </span>
    </div>
  );
}

/**
 * Strike meter: identical-failure pips per tool and the phase a lock clears in.
 * Counts and lock flags are the dispatcher's; the clearing phase is the next
 * phase on the engine clock. One dot per recorded failure, no invented limit.
 */
function GuardStrip({ guards }: { guards: TurnContext['guards'] }) {
  if (guards === undefined || guards.locks.length === 0) return null;
  return (
    <div className="mt-1 space-y-0.5 font-sans text-[11px]">
      {guards.locks.map((lock) => (
        <p key={lock.tool} className="flex flex-wrap items-center gap-1">
          <span
            className={lock.locked ? 'font-medium text-warning' : undefined}
          >
            {lock.tool}
          </span>
          <span
            className="flex items-center gap-0.5"
            aria-label={`${lock.failures} identical failure${lock.failures === 1 ? '' : 's'}`}
          >
            {Array.from({ length: Math.min(lock.failures, 5) }, (_, index) => (
              <span
                key={index}
                aria-hidden="true"
                className="inline-block size-1.5 rounded-full bg-warning"
              />
            ))}
            <span className="tabular-nums text-muted-foreground">
              ×{lock.failures}
            </span>
          </span>
          <span className="text-muted-foreground">
            {lock.locked ? 'locked' : 'identical failures'} · clears{' '}
            {lock.clearingPhase}
          </span>
        </p>
      ))}
    </div>
  );
}

/**
 * HUD strip: one row of what a farmer checks at a glance - day, weather, cash
 * and action pips - with benchmark provenance folded into Run details and the
 * time controls collapsed to Next phase plus Rest.
 */
export function Hud({
  context,
  farmName,
  title,
  cashDeltaCents,
  onSleep,
  onAdvancePhase,
  receipt,
}: {
  context: TurnContext;
  farmName: string;
  /** Cosmetic rank earned from milestones. */
  title?: string;
  /** Cash change since the last turn, in cents, for the count-up delta. */
  cashDeltaCents?: number;
  /** Opens the sleep dialog; omitted on read-only surfaces. */
  onSleep?: () => void;
  /** Closes the phase; omitted on read-only surfaces. */
  onAdvancePhase?: () => void;
  /** Boundary receipt lines for the last day/phase change. */
  receipt?: readonly string[];
}) {
  const view = buildFarmView(context);
  if (view === undefined) return null;
  const clock = dayClockState(context);
  const powerSeam = powerSeamReadout(
    asRecord(context.desks?.infrastructure)['power'],
  );
  const budget = context.roundBudget;
  const roundsLeft = budget?.left ?? context.session.roundsLeft;
  const weather = view.weather;
  const seasonWord = seasonLabel(context.calendar?.season ?? weather?.today);
  return (
    <Card>
      <CardContent className="space-y-2 py-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="min-w-0">
            <p className="text-[10px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Guided farm
            </p>
            <p className="truncate text-base font-semibold leading-tight">
              {farmName}
            </p>
            {title === undefined ? null : (
              <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                <span aria-hidden="true">★</span> {title}
              </p>
            )}
          </div>
          <div
            key={`${view.day}-${view.phase}`}
            className={`fb-stamp rounded-lg bg-gradient-to-r px-3 py-1 ${phaseGradient(view.phase)}`}
          >
            <p className="text-xs font-semibold uppercase tracking-[0.18em]">
              {phaseGlyph(view.phase)} {view.phase}
            </p>
            <p className="text-xs tabular-nums">
              Day {view.day} · Year {view.yearIndex + 1}
            </p>
          </div>
          <div className="text-xs">
            <CashReadout
              cashCents={view.cashCents}
              {...(cashDeltaCents === undefined
                ? {}
                : { deltaCents: cashDeltaCents })}
            />
            <p className="text-xs tabular-nums text-muted-foreground">
              debt {money(view.debtCents)}
              {view.navCents === undefined
                ? ''
                : ` · net worth ${money(view.navCents)}`}
            </p>
          </div>
          <div className="text-xs">
            <p className="tabular-nums">
              {seasonWord ?? 'Weather not published'}
              {weather?.highC === undefined || weather.lowC === undefined
                ? ''
                : ` · ${weather.highC}°/${weather.lowC}°`}
              {weather?.precipMm === undefined
                ? ''
                : ` · rain ${weather.precipMm} mm`}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {clock.boundaryLine}
            </p>
          </div>
          <PhaseStrip phase={view.phase} roundsLeft={roundsLeft} />
          <RoundPips
            left={roundsLeft}
            {...(budget === undefined ? {} : { max: budget.max })}
          />
          <div className="ml-auto flex flex-wrap items-center gap-1.5">
            {onAdvancePhase === undefined ? null : (
              <Button
                size="sm"
                onClick={onAdvancePhase}
                title="Close the phase and move the clock (n)"
              >
                Next phase →
              </Button>
            )}
            {onSleep === undefined ? null : (
              <Button
                size="sm"
                variant="outline"
                onClick={onSleep}
                title="Skip ahead or sleep several days (r)"
              >
                Rest…
              </Button>
            )}
            <details className="relative">
              <summary className="fb-focus cursor-pointer rounded-2xl border px-2.5 py-1 text-sm hover:bg-muted">
                Run details
              </summary>
              <div className="absolute right-0 z-20 mt-1 max-h-96 w-80 max-w-[90vw] space-y-2 overflow-auto rounded-xl border bg-background p-3 text-xs shadow-xl">
                <div className="flex flex-wrap gap-1">
                  {context.session.rulesetId === undefined ? (
                    <Badge variant="outline">Ruleset not reported</Badge>
                  ) : (
                    <Badge variant="secondary">
                      {context.session.rulesetId}
                      {context.session.difficulty === undefined
                        ? ''
                        : ` · ${context.session.difficulty}`}
                    </Badge>
                  )}
                  {context.session.observability === undefined ? (
                    <Badge variant="outline">Fidelity not reported</Badge>
                  ) : (
                    <Badge
                      variant={
                        context.session.observability === 'full'
                          ? 'outline'
                          : 'destructive'
                      }
                      title="Observation fidelity: how much of the farm's true state this run reports."
                    >
                      fidelity: {context.session.observability}
                    </Badge>
                  )}
                  <Badge variant="outline">
                    {context.session.practice
                      ? 'Practice · unranked'
                      : 'Scored'}
                  </Badge>
                  <Badge variant="outline">
                    Guided Farm · {context.session.autonomyLabel}
                  </Badge>
                  <Badge variant="outline">{context.session.status}</Badge>
                  {context.session.catalogHash === undefined ? null : (
                    <button
                      type="button"
                      title={`Catalog pin ${context.session.catalogHash} (click to copy)`}
                      onClick={() => {
                        void navigator.clipboard?.writeText(
                          context.session.catalogHash ?? '',
                        );
                      }}
                      className="rounded-full border px-2 py-0.5 font-mono text-[10px] hover:bg-muted"
                    >
                      catalog {shortHash(context.session.catalogHash)}
                    </button>
                  )}
                  {context.spatial?.worldScope === undefined ? null : (
                    <Badge variant="outline">
                      world {context.spatial.worldScope}
                      {context.spatial.cacheVersion === undefined
                        ? ' · cache version not published'
                        : ` · cache v${context.spatial.cacheVersion}`}
                    </Badge>
                  )}
                  <Badge variant="outline">
                    horizon {context.session.horizonDays}d · day of year{' '}
                    {view.day}
                  </Badge>
                </div>
                {context.session.rulesetId === undefined ? null : (
                  <p className="text-[11px] text-muted-foreground">
                    {/realism/i.test(context.session.rulesetId)
                      ? 'Zones and cells are simulated in Realism seasons.'
                      : 'Standard seasons use whole-field values; zones and cells are not simulated.'}{' '}
                    <a href="/settings" className="underline">
                      Season setup
                    </a>
                  </p>
                )}
                {context.calendar === undefined ? null : (
                  <SeasonJourney calendar={context.calendar} />
                )}
                <div className="space-y-0.5 font-mono text-[11px]">
                  {farmHeaderLines(view).map((line) => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
                {powerSeam === undefined ? null : (
                  <p
                    className={
                      powerSeam.gridUp ? undefined : 'text-destructive'
                    }
                  >
                    {powerSeam.gridUp ? 'Grid up' : 'Grid DOWN'}
                    {powerSeam.cause === undefined
                      ? ''
                      : ` (${powerSeam.cause})`}
                    {powerSeam.gridUp
                      ? ''
                      : ` · ${powerSeam.outageDaysRemaining} day(s) left`}
                    {powerSeam.nightsLeft === undefined
                      ? ' · backup nights not published'
                      : ` · ~${powerSeam.nightsLeft} backup nights at load`}
                    {powerSeam.pausedAutomation.length === 0
                      ? ''
                      : ` · ${powerSeam.pausedAutomation.length} automation paused`}
                  </p>
                )}
                <GuardStrip guards={context.guards} />
                {(() => {
                  const missed = (context.parlourCrew ?? []).filter(
                    (row) => row.milkingsMissed > 0,
                  );
                  if (missed.length === 0) return null;
                  return (
                    <p className="rounded border border-warning/50 bg-warning/10 px-2 py-1 text-[11px]">
                      Milking due: {missed.length} herd
                      {missed.length === 1 ? '' : 's'} -
                      {missed
                        .map(
                          (row) =>
                            ` ${row.herdId} ${row.milkingsDone}/${row.milkingsDue} done, ${row.milkingsMissed} missed`,
                        )
                        .join(';')}
                    </p>
                  );
                })()}
                {(context.weather?.days ?? []).length === 0 &&
                context.desks?.weather?.climate === undefined ? null : (
                  <WeatherStrip
                    weather={context.weather}
                    climate={context.desks?.weather?.climate}
                    fields={context.fields}
                  />
                )}
              </div>
            </details>
          </div>
        </div>
        {powerSeam === undefined ? null : (
          <p
            className={`rounded border px-2 py-1 text-[11px] ${
              powerSeam.gridUp
                ? 'text-muted-foreground'
                : 'border-destructive/50 text-destructive'
            }`}
          >
            Utilities:{' '}
            {powerSeam.gridUp
              ? 'grid up'
              : `grid DOWN${powerSeam.cause === undefined ? '' : ` (${powerSeam.cause})`}`}
            {powerSeam.gridUp
              ? ''
              : ` · ${powerSeam.outageDaysRemaining} day(s) left`}
            {powerSeam.nightsLeft === undefined
              ? ''
              : ` · ~${powerSeam.nightsLeft} backup nights`}
            {powerSeam.pausedAutomation.length === 0
              ? ''
              : ` · ${powerSeam.pausedAutomation.length} automation paused`}
          </p>
        )}
        {context.session.observability === undefined ||
        context.session.observability === 'full' ? null : (
          <p className="rounded border border-warning/50 bg-warning/10 px-2 py-1 text-[11px]">
            Under {context.session.observability} fidelity some records are
            withheld, noisy or delayed. A missing value is not zero - open the
            record to see what is reported.
          </p>
        )}
        {receipt === undefined || receipt.length === 0 ? null : (
          <div className="rounded border border-dashed px-2 py-1 text-[11px]">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Boundary receipt
            </p>
            <ul className="space-y-0.5">
              {receipt.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            {onSleep === undefined ? null : (
              <button
                type="button"
                onClick={onSleep}
                className="mt-1 rounded border px-1.5 py-0.5 text-[11px] hover:bg-muted"
              >
                Sleep again
              </button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function QuestRow({ objective }: { objective: GameObjective }) {
  return (
    <li className="flex gap-2 text-sm">
      <span aria-hidden="true" className="font-mono">
        {objective.done ? '[x]' : '[ ]'}
      </span>
      <span>
        <span className={objective.done ? 'line-through opacity-60' : ''}>
          {objective.label}
        </span>
        {objective.done ? null : (
          <span className="block text-xs text-muted-foreground">
            {objective.hint}
          </span>
        )}
      </span>
    </li>
  );
}

export function Objectives({
  objectives,
  onOpenAction,
}: {
  objectives: readonly GameObjective[];
  onOpenAction?: (actionId: string) => void;
}) {
  const ladder = questLadder(objectives);
  const next = ladder.next;
  const pct =
    ladder.total === 0 ? 0 : Math.round((ladder.done / ladder.total) * 100);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quests</CardTitle>
        <CardDescription>
          {ladder.done}/{ladder.total} complete - your first week on the farm.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        <div
          className="h-1.5 overflow-hidden rounded bg-muted"
          role="progressbar"
          aria-label="First-week quests"
          aria-valuenow={ladder.done}
          aria-valuemin={0}
          aria-valuemax={ladder.total}
        >
          <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
        </div>
        {next === undefined ? (
          <p className="text-sm text-success">
            Every first-week quest is done. Keep farming - the season is longer
            than the tutorial.
          </p>
        ) : (
          <div className="rounded-lg border border-primary/40 bg-primary/5 p-2">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Next quest
            </p>
            <p className="text-sm font-semibold">{next.label}</p>
            <p className="text-xs text-muted-foreground">{next.hint}</p>
            {next.actionId !== undefined && onOpenAction !== undefined ? (
              <Button
                size="sm"
                className="mt-1.5"
                onClick={() => onOpenAction(next.actionId ?? '')}
              >
                Open
              </Button>
            ) : null}
          </div>
        )}
        {ladder.upcoming.length === 0 ? null : (
          <ul className="space-y-1">
            {ladder.upcoming.map((objective) => (
              <QuestRow key={objective.id} objective={objective} />
            ))}
          </ul>
        )}
        {ladder.rest.length === 0 ? null : (
          <details className="rounded border border-dashed px-2 py-1">
            <summary className="cursor-pointer text-xs text-muted-foreground">
              {ladder.rest.length} more quest
              {ladder.rest.length === 1 ? '' : 's'} this week
            </summary>
            <ul className="mt-1 space-y-1">
              {ladder.rest.map((objective) => (
                <QuestRow key={objective.id} objective={objective} />
              ))}
            </ul>
          </details>
        )}
      </CardContent>
    </Card>
  );
}
