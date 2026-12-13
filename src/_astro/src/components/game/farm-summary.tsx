import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { asRecord } from '@/game/format';
import { powerSeamReadout } from '@/game/power-plan';
import type { GameObjective } from '@/game/tutorial';
import { buildFarmView, farmHeaderLines } from '@/game/view-model';
import { shortHash } from '@/lib/format';
import { dayClockState } from './day-clock';
import { SeasonJourney } from './season-journey';
import { WeatherStrip } from './weather-strip';

const PHASE_CLASSES: Record<string, string> = {
  morning:
    'from-amber-200/70 to-sky-200/50 dark:from-amber-900/30 dark:to-sky-900/20',
  afternoon:
    'from-amber-300/60 to-orange-200/40 dark:from-amber-800/30 dark:to-orange-900/20',
  evening:
    'from-orange-300/60 to-rose-300/40 dark:from-orange-900/30 dark:to-rose-900/20',
  night:
    'from-indigo-300/40 to-slate-400/30 dark:from-indigo-900/30 dark:to-slate-800/30',
};

const DAY_PHASES = ['morning', 'afternoon', 'evening', 'night'] as const;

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
            className={`flex-1 rounded bg-gradient-to-r px-1.5 py-0.5 text-center text-[10px] uppercase tracking-wide ${
              PHASE_CLASSES[entry] ?? 'from-muted to-background'
            } ${current ? 'font-semibold ring-1 ring-foreground/40' : 'opacity-60'}`}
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
 * Strike meter: identical-failure pips per tool and the phase a lock clears in.
 * Counts and lock flags are the dispatcher's; the clearing phase is the next
 * phase on the engine clock. One dot per recorded failure, no invented limit.
 */
function GuardStrip({
  guards,
}: {
  guards: TurnContext['guards'];
}) {
  if (guards === undefined || guards.locks.length === 0) return null;
  return (
    <div className="mt-1 space-y-0.5 font-sans text-[11px]">
      {guards.locks.map((lock) => (
        <p key={lock.tool} className="flex flex-wrap items-center gap-1">
          <span className={lock.locked ? 'font-medium text-warning' : undefined}>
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

export function Hud({
  context,
  farmName,
  onSleep,
  receipt,
}: {
  context: TurnContext;
  farmName: string;
  /** Opens the sleep dialog; omitted on read-only surfaces. */
  onSleep?: () => void;
  /** Boundary receipt lines for the last day/phase change. */
  receipt?: readonly string[];
}) {
  const view = buildFarmView(context);
  if (view === undefined) return null;
  const clock = dayClockState(context);
  const powerSeam = powerSeamReadout(
    asRecord(context.desks?.infrastructure)['power'],
  );
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {farmName}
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
            {context.session.practice ? 'Practice · unranked' : 'Scored'}
          </Badge>
          {context.session.catalogHash === undefined ? null : (
            <button
              type="button"
              title={`Catalog pin ${context.session.catalogHash} (click to copy)`}
              onClick={() => {
                void navigator.clipboard?.writeText(
                  context.session.catalogHash ?? '',
                );
              }}
              className="rounded-full border px-2 py-0.5 font-mono text-[10px] font-normal hover:bg-muted"
            >
              catalog {shortHash(context.session.catalogHash)}
            </button>
          )}
        </CardTitle>
        <CardDescription>
          Mouse-first management view. The farm work happens behind the scenes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 font-mono text-xs">
        {context.session.observability === undefined ||
        context.session.observability === 'full' ? null : (
          <p className="rounded border border-warning/50 bg-warning/10 px-2 py-1 font-sans text-[11px]">
            Under {context.session.observability} fidelity some records are
            withheld, noisy or delayed. A missing value is not zero - open the
            record to see what is reported.
          </p>
        )}
        <div
          key={`${view.day}-${view.phase}`}
          className={`fb-rise mb-2 rounded-lg bg-gradient-to-r px-3 py-2 ${
            PHASE_CLASSES[view.phase] ?? 'from-muted to-background'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="font-semibold uppercase tracking-[0.2em]">
              {view.phase}
            </span>
            <span>
              Day {view.day} · Year {view.yearIndex + 1}
            </span>
          </div>
          <PhaseStrip
            phase={view.phase}
            roundsLeft={context.roundBudget?.left}
          />
          <div className="mt-1 flex flex-wrap items-center gap-2 font-sans text-[11px]">
            <span className="text-muted-foreground">{clock.boundaryLine}</span>
            {onSleep === undefined ? null : (
              <button
                type="button"
                onClick={onSleep}
                className="rounded border px-1.5 py-0.5 hover:bg-muted"
              >
                Sleep…
              </button>
            )}
          </div>
          <GuardStrip guards={context.guards} />
        </div>
        {receipt === undefined || receipt.length === 0 ? null : (
          <div className="mb-2 rounded border border-dashed px-2 py-1 font-sans text-[11px]">
            <p className="text-[10px] uppercase tracking-wide text-muted-foreground">
              Boundary receipt
            </p>
            <ul className="space-y-0.5">
              {receipt.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        )}
        {context.calendar === undefined ? null : (
          <div className="mb-2">
            <SeasonJourney calendar={context.calendar} />
          </div>
        )}
        <div className="mb-2 space-y-1">
          <div className="flex justify-between text-[11px] text-muted-foreground">
            <span>Season progress</span>
            <span>
              Day {view.day} of {view.horizonDays}
            </span>
          </div>
          <progress
            aria-label="Season progress"
            className="h-1.5 w-full overflow-hidden rounded accent-foreground"
            value={view.day}
            max={Math.max(1, view.horizonDays)}
          />
        </div>
        {farmHeaderLines(view).map((line) => (
          <p key={line}>{line}</p>
        ))}
        {view.weather === undefined ? null : (
          <p className="text-muted-foreground">
            Weather {view.weather.highC ?? '?'}°/{view.weather.lowC ?? '?'}° ·
            rain {view.weather.precipMm ?? 0} mm
            {view.weather.today === undefined ? '' : ` · ${view.weather.today}`}
          </p>
        )}
        {powerSeam === undefined ? null : (
          <p className={powerSeam.gridUp ? undefined : 'text-destructive'}>
            {powerSeam.gridUp ? 'Grid up' : 'Grid DOWN'}
            {powerSeam.cause === undefined ? '' : ` (${powerSeam.cause})`}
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
        {(context.weather?.days ?? []).length === 0 ? null : (
          <WeatherStrip weather={context.weather} />
        )}
      </CardContent>
    </Card>
  );
}

export function Objectives({
  objectives,
}: {
  objectives: readonly GameObjective[];
}) {
  const done = objectives.filter((objective) => objective.done).length;
  return (
    <Card>
      <CardHeader>
        <CardTitle>First week</CardTitle>
        <CardDescription>
          {done}/{objectives.length} objectives complete.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-1 text-sm">
          {objectives.map((objective) => (
            <li key={objective.id} className="flex gap-2">
              <span aria-hidden="true" className="font-mono">
                {objective.done ? '[x]' : '[ ]'}
              </span>
              <span>
                <span
                  className={objective.done ? 'line-through opacity-60' : ''}
                >
                  {objective.label}
                </span>
                {objective.done ? null : (
                  <span className="block text-xs text-muted-foreground">
                    {objective.hint}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
