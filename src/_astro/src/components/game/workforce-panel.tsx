import { isDefined } from 'remeda';
import type { TurnContext } from '@/api/types.ts';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { toolLabel } from '@/game/tool-labels';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Workforce panel]]
const SHORTCUTS = [
  'hire_worker',
  'manage_workforce',
  'train_worker',
  'fire_worker',
] as const;

/** Player-facing names; unknown tools fall back to the shared tool label map. */
const SHORTCUT_LABELS: Record<string, string> = {
  hire_worker: 'Hire a worker',
  manage_workforce: 'Manage the crew',
  train_worker: 'Train a worker',
  fire_worker: 'Let a worker go',
};

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function pick(
  record: Record<string, unknown>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

export function WorkforcePanel({
  context,
  onUseTool,
}: {
  context: TurnContext | undefined;
  onUseTool: (name: string) => void;
}) {
  if (context === undefined) return null;
  const workers = context.workers.map(asRecord);
  const hired = workers.filter((worker) => worker['owner'] !== true);
  const owner = workers.find((worker) => worker['owner'] === true);
  const automationLabour = asRecord(
    asRecord(asRecord(asRecord(context.desks)['infrastructure'])['automation'])[
      'labour'
    ],
  );
  const hoursSaved = automationLabour['hoursSavedPerDay'];
  const hoursStillRequired = automationLabour['hoursStillRequiredPerDay'];
  const hoursNet = automationLabour['netHoursSavedPerDay'];
  const tools = SHORTCUTS.map((name) =>
    context.tools.find((tool) => tool.name === name),
  ).filter(isDefined);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Crew</CardTitle>
        <CardDescription>
          {hired.length} employed · wages, skills, and standing duties.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-2">
        {owner === undefined ? null : (
          <p className="rounded border bg-muted/40 px-2 py-1.5 text-xs">
            <span className="font-medium">Owner (you)</span>{' '}
            {typeof owner['hoursUsedToday'] === 'number'
              ? `${owner['hoursUsedToday']}${
                  typeof owner['shiftHours'] === 'number'
                    ? ` / ${owner['shiftHours']}`
                    : ''
                } h`
              : 'hours not published'}{' '}
            · span {String(owner['spanUsed'] ?? '?')} /{' '}
            {String(owner['spanLimit'] ?? '?')} · 0¢/hr, unpaid
          </p>
        )}
        {typeof hoursSaved !== 'number' &&
        typeof hoursStillRequired !== 'number' ? null : (
          <p className="rounded border px-2 py-1.5 text-xs">
            Automation:{' '}
            {typeof hoursSaved === 'number'
              ? `${hoursSaved} h/day saved`
              : 'saved hours not published'}
            {' · '}
            {typeof hoursStillRequired === 'number'
              ? `${hoursStillRequired} h/day still needed`
              : 'remaining hours not published'}
            {typeof hoursNet === 'number'
              ? ` · net ${hoursNet} h/day`
              : ''}
          </p>
        )}
        {hired.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No hired workers. You are the whole crew - hire help when your hours
            run out.
          </p>
        ) : (
          <ul className="space-y-1 text-xs">
            {hired.map((worker, index) => {
              const id =
                pick(worker, ['workerId', 'worker_id', 'id']) ??
                `worker-${index + 1}`;
              const role = pick(worker, ['role']) ?? 'worker';
              const skill =
                typeof worker['skill'] === 'number'
                  ? worker['skill']
                  : undefined;
              const wage =
                typeof worker['wageCentsPerHour'] === 'number'
                  ? worker['wageCentsPerHour']
                  : undefined;
              const fatigue =
                typeof worker['fatigue'] === 'number'
                  ? worker['fatigue']
                  : undefined;
              const morale =
                typeof worker['morale'] === 'number'
                  ? worker['morale']
                  : undefined;
              const certifications = Array.isArray(worker['certifications'])
                ? worker['certifications'].filter(
                    (entry): entry is string => typeof entry === 'string',
                  )
                : [];
              return (
                <li key={id} className="rounded border px-2 py-1.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium">{role}</span>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {id}
                    </span>
                    {worker['injured'] === true ? (
                      <span className="rounded bg-destructive/10 px-1.5 text-destructive">
                        injured
                      </span>
                    ) : null}
                    {worker['ill'] === true ? (
                      <span className="rounded bg-destructive/10 px-1.5 text-destructive">
                        ill
                      </span>
                    ) : null}
                    {worker['timeOffDays'] === undefined ? null : (
                      <span className="text-muted-foreground">
                        off {String(worker['timeOffDays'])}d
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 flex flex-wrap gap-x-3 text-muted-foreground">
                    {skill === undefined ? null : (
                      <span>skill {skill.toFixed(2)}</span>
                    )}
                    {wage === undefined ? null : <span>{money(wage)}/hr</span>}
                    {fatigue === undefined ? null : (
                      <span>fatigue {Math.round(fatigue)}</span>
                    )}
                    {morale === undefined ? null : (
                      <span>morale {Math.round(morale)}</span>
                    )}
                    {certifications.length === 0 ? null : (
                      <span>cert: {certifications.join(', ')}</span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        <div className="flex flex-wrap gap-1">
          {tools.map((tool) => (
            <Button
              key={tool.name}
              size="sm"
              variant="outline"
              disabled={!tool.available}
              title={`${toolLabel(tool.name)} - ${tool.prerequisite ?? tool.description}`}
              onClick={() => onUseTool(tool.name)}
            >
              {SHORTCUT_LABELS[tool.name] ?? toolLabel(tool.name)}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
