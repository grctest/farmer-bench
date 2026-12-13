import type { TurnContext } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { GameObjective } from '@/game/tutorial';
import { buildFarmView, farmHeaderLines } from '@/game/view-model';
import { SeasonJourney } from './season-journey';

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

export function Hud({
  context,
  farmName,
}: {
  context: TurnContext;
  farmName: string;
}) {
  const view = buildFarmView(context);
  if (view === undefined) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          {farmName}
          <Badge variant="secondary">Standard · scored</Badge>
        </CardTitle>
        <CardDescription>
          Mouse-first management view. The farm work happens behind the scenes.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-1 font-mono text-xs">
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
        </div>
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
