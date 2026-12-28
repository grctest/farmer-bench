import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { SettlementTicket } from '@/components/common/game-flows';
import { MetricGauge } from '@/components/common/game-ui';
import { Button } from '@/components/ui/button';
import { asRecord } from '@/game/format';
import { fatigueBand } from '@/game/crew-plan';
import { workerOptions } from '@/game/entity-options';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import {
  alternativeWorkers,
  fatigueAfterHours,
  skillShortfall,
  taskWageEstimate,
  workerChoices,
} from '@/game/worker-plan';
import { money } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Worker task wizard]]
const CHORES = [
  ['night_check', 'Night check', 'Walk stock and water at night.'],
  ['lambing_watch', 'Lambing watch', 'Watch expectant ewes.'],
  ['scouting_transect', 'Scouting transect', 'Walk a pest scouting line.'],
  ['water_round', 'Water round', 'Check troughs and waterers.'],
  ['records_filing', 'Records filing', 'File the day paperwork.'],
  ['parts_run', 'Parts run', 'Fetch a part from town.'],
  ['forage_cut_check', 'Forage cut check', 'Check forage moisture.'],
  ['feeding_assist', 'Feeding assist', 'Help run the feed wagon.'],
  ['spray', 'Spray', 'Apply a spray pass.'],
  ['spray_guard', 'Spray guard', 'Guard a spray operation.'],
  ['harvest_support', 'Harvest support', 'Keep the combine moving.'],
  ['fence_patrol', 'Fence patrol', 'Walk and fix fence.'],
  ['ditch_mowing', 'Ditch mowing', 'Mow the ditches.'],
  ['lane_culvert_check', 'Lane / culvert check', 'Check lanes and culverts.'],
  ['water_rounds', 'Water rounds', 'Multiple water rounds.'],
] as const;
/** Chores that are really field operations, so they are never read as errands. */
const FIELD_OPERATION_CHORES = new Set([
  'spray',
  'spray_guard',
  'harvest_support',
  'forage_cut_check',
]);

export function WorkerTaskWizard({
  context,
  actions,
  onOpenAction,
  onClose,
}: {
  context: TurnContext;
  actions: readonly GameActionView[];
  onOpenAction: (id: string, prefill?: Record<string, unknown>) => void;
  onClose: () => void;
}) {
  const [state, dispatch] = useReducer(wizardReducer, initialWizard(3));
  const workers = (() => {
    const order = new Map(
      workerOptions(context.workers ?? []).map((option, index) => [
        option.value,
        index,
      ]),
    );
    return [...workerChoices(context.workers)].sort(
      (left, right) =>
        (order.get(left.id) ?? Number.MAX_SAFE_INTEGER) -
        (order.get(right.id) ?? Number.MAX_SAFE_INTEGER),
    );
  })();
  const [chore, setChore] = useState<string>(CHORES[0][0]);
  const [workerId, setWorkerId] = useState<string | undefined>(workers[0]?.id);
  const [hours, setHours] = useState(4);
  const [instructions, setInstructions] = useState('');
  const worker = workers.find((entry) => entry.id === workerId) ?? workers[0];
  const choreInfo = CHORES.find((entry) => entry[0] === chore) ?? CHORES[0];
  const readiness = asRecord(context.desks?.readiness);
  const minSkillByTask = asRecord(readiness['taskKindMinSkill']);
  const minSkill =
    typeof minSkillByTask[chore] === 'number'
      ? minSkillByTask[chore]
      : undefined;
  const workerSkill = worker?.skill;
  const shortfall = skillShortfall(worker, minSkill);
  const skillShort = shortfall !== undefined;
  const wage = taskWageEstimate(worker, hours);
  const wageCents = wage.totalCents ?? wage.baseCents;
  const hoursToday = worker?.hoursToday;
  const shiftHours = worker?.shiftHours;
  const fatigueNow = worker?.fatigue;
  const workerExhausted = fatigueNow !== undefined && fatigueNow >= 80;
  const alternatives = alternativeWorkers(workers, worker?.id);
  const action = actions.find((entry) => entry.toolName === 'assign_task');
  const canNext =
    state.step === 0
      ? chore.length > 0
      : state.step === 1
        ? worker !== undefined && !skillShort && !workerExhausted
        : hours > 0 && action?.available === true;

  const confirm = (): void => {
    if (action === undefined || worker === undefined) return;
    const prefill: Record<string, unknown> = {};
    const pick = (pattern: RegExp, value: unknown): void => {
      const key = action.propertyKeys.find((entry) => pattern.test(entry));
      if (key !== undefined) prefill[key] = value;
    };
    pick(/^(kind|task|task_kind)$/, chore);
    pick(/^(worker_id|workerId|operator_id|operatorId)$/, worker.id);
    pick(/^(hours|duration|hours_worked)$/, hours);
    if (instructions.trim().length > 0) {
      pick(/^(instructions|instruction|notes|note|details)$/, instructions.trim());
    }
    onOpenAction(action.id, prefill);
    onClose();
  };

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Assign a task"
      steps={[
        { id: 'chore', label: 'Chore' },
        { id: 'worker', label: 'Worker' },
        { id: 'hours', label: 'Hours' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      onConfirm={confirm}
      onClose={onClose}
      canNext={canNext}
      confirmLabel="Open task form"
      closeLabel="Close"
      preview={
        <div className="space-y-2">
          <SettlementTicket
            subtitle={`${choreInfo[1]} · ${worker?.name ?? 'worker'}`}
            rows={[
              { label: 'Chore', value: choreInfo[1] },
              { label: 'Worker', value: worker?.name ?? '—' },
              { label: 'Hours', value: String(hours) },
              ...(hoursToday === undefined
                ? []
                : [
                    {
                      label: 'Hours today',
                      value: `${hoursToday} → ${hoursToday + hours}${
                        shiftHours === undefined ? '' : ` of ${shiftHours}`
                      }`,
                    },
                  ]),
              ...(fatigueNow === undefined
                ? []
                : [
                    {
                      label: 'Fatigue',
                      value: `${fatigueNow}% (${fatigueBand(fatigueNow)}) → ${fatigueAfterHours(
                        fatigueNow,
                        hours,
                      )}% (${fatigueBand(fatigueAfterHours(fatigueNow, hours))})`,
                    },
                  ]),
              {
                label: 'Wage / hour',
                value: money(worker?.wageCentsPerHour ?? 0),
              },
              ...(wage.overtimeCents === undefined
                ? []
                : [
                    {
                      label: 'Overtime',
                      value: `${wage.overtimeHours} h × ${wage.overtimeMultiplier}× = +${money(wage.overtimeCents)}`,
                    },
                  ]),
              ...(instructions.trim().length === 0
                ? []
                : [{ label: 'Instructions', value: instructions.trim() }]),
            ]}
            netCents={wageCents}
            netLabel={
              wage.totalCents === undefined ? 'Base wage' : 'Wage incl. overtime'
            }
          />
          <ul className="space-y-0.5 text-[11px] text-muted-foreground">
            <li>
              Estimate only: the engine applies skill, fatigue, overtime and
              vague-instruction modifiers.
            </li>
            <li>
              Fatigue scale: Rested under 50%, Tired at 50-79%, Overloaded at
              80% and above.
            </li>
            {alternatives.length === 0 ? null : (
              <li>
                Rested alternatives:{' '}
                {alternatives
                  .map((entry) => `${entry.name} (${entry.fatigue}% fatigue)`)
                  .join(', ')}
                .
              </li>
            )}
            {skillShort ? (
              <li className="text-destructive">
                {worker?.name ?? 'This worker'} has skill{' '}
                {workerSkill?.toFixed(2)} but {choreInfo[1]} needs{' '}
                {minSkill?.toFixed(2)} (short by {shortfall}). Pick a more
                skilled hand.
              </li>
            ) : null}
            {workerExhausted ? (
              <li className="text-destructive">
                {worker?.name ?? 'This worker'} is overloaded at{' '}
                {fatigueNow}% fatigue. Pick a rested hand before ordering the
                task.
              </li>
            ) : null}
            {wage.warnings.map((warning) => (
              <li key={warning} className="text-destructive">
                {warning}
              </li>
            ))}
          </ul>
        </div>
      }
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the chore. Vague instructions cost extra hours in the engine.
          </p>
          <ul className="max-h-60 space-y-0.5 overflow-auto">
            {CHORES.map(([id, label, hint]) => (
              <li key={id}>
                <button
                  type="button"
                  aria-pressed={id === chore}
                  onClick={() => setChore(id)}
                  className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                >
                  <span>{label}</span>
                  {FIELD_OPERATION_CHORES.has(id) ? (
                    <span className="text-warning">field operation</span>
                  ) : null}
                  <span className="text-muted-foreground">{hint}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : state.step === 1 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the worker. Fatigue and availability matter.
          </p>
          {workers.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No workers are employed yet.
            </p>
          ) : (
            <ul className="space-y-1">
              {workers.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-pressed={entry.id === worker?.id}
                    onClick={() => setWorkerId(entry.id)}
                    className="w-full space-y-1 rounded border px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="flex flex-wrap items-baseline gap-2">
                      <span>{entry.name}</span>
                      {entry.role === undefined ? null : (
                        <span className="text-muted-foreground">
                          {entry.role}
                        </span>
                      )}
                      {entry.specialty === undefined ||
                      entry.specialty === null ? null : (
                        <span className="text-muted-foreground">
                          specialty {entry.specialty}
                        </span>
                      )}
                      {entry.ppeEligible === false ? (
                        <span className="text-destructive">PPE required</span>
                      ) : entry.ppeStocked === true ? (
                        <span className="text-muted-foreground">
                          PPE stocked
                        </span>
                      ) : null}
                      {entry.hoursToday === undefined ? null : (
                        <span className="text-muted-foreground">
                          {entry.hoursToday}
                          {entry.shiftHours === undefined
                            ? ''
                            : ` / ${entry.shiftHours}`}{' '}
                          h today
                        </span>
                      )}
                      <span className="ml-auto tabular-nums">
                        {entry.owner === true
                          ? 'unpaid'
                          : `${money(entry.wageCentsPerHour)}/h`}
                      </span>
                    </span>
                    <MetricGauge
                      label={`Fatigue · skill ${entry.skill ?? '?'}`}
                      value={entry.fatigue}
                      tone={
                        entry.fatigue >= 80
                          ? 'danger'
                          : entry.fatigue >= 50
                            ? 'warning'
                            : 'success'
                      }
                    />
                    {entry.flags.length === 0 ? null : (
                      <span className="text-destructive">
                        {entry.flags.join(', ')}
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            How many hours should the chore take?
          </p>
          <label className="flex items-center gap-2 text-sm">
            Hours
            <input
              type="number"
              aria-label="Hours"
              min={1}
              max={12}
              step={0.5}
              value={hours}
              onChange={(event) =>
                setHours(
                  Math.max(1, Math.min(12, Number(event.target.value) || 1)),
                )
              }
              className="w-24 rounded border bg-background px-2 py-1"
            />
          </label>
          <div className="flex flex-wrap gap-1">
            {[1, 2, 4, 6, 8].map((value) => (
              <Button
                key={value}
                size="sm"
                variant={hours === value ? 'default' : 'outline'}
                onClick={() => setHours(value)}
              >
                {value}h
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Base wage: {money(wage.baseCents)} ({hours}h ×{' '}
            {money(worker?.wageCentsPerHour ?? 0)}/h).
            {wage.overtimeCents === undefined
              ? ''
              : ` Plus ${money(wage.overtimeCents)} overtime for ${wage.overtimeHours} h above the ${shiftHours} h shift at ${wage.overtimeMultiplier}×.`}
          </p>
          <label className="block space-y-1 text-xs">
            <span className="text-muted-foreground">
              Instructions (optional - vague instructions cost extra hours)
            </span>
            <textarea
              aria-label="Instructions"
              rows={2}
              value={instructions}
              onChange={(event) => setInstructions(event.target.value)}
              className="w-full rounded border bg-background px-2 py-1"
              placeholder="e.g. Spray the north 40 only; skip the buffer."
            />
          </label>
        </div>
      )}
    </ChoreWizard>
  );
}
