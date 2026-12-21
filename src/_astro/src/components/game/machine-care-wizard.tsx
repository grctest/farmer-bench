import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { PreviewPanel } from '@/components/common/game-flows';
import { Button } from '@/components/ui/button';
import { machineChoices, machinePlan } from '@/game/machine-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';

// @lat: [[web-client#Web client#Components#Machine care wizard]]
const MACHINE_TOOL =
  /machine|equipment|implement|tractor|combine|planter|sprayer|trailer|repair|service|maintenance|fuel/i;

export function MachineCareWizard({
  context,
  actions,
  onOpenAction,
  onClose,
}: {
  context: TurnContext;
  actions: readonly GameActionView[];
  onOpenAction: (
    id: string,
    prefill?: Record<string, unknown>,
    targetId?: string,
  ) => void;
  onClose: () => void;
}) {
  const [state, dispatch] = useReducer(wizardReducer, initialWizard(2));
  const machines = machineChoices(context.machines);
  const [machineId, setMachineId] = useState<string | undefined>(
    machines[0]?.id,
  );
  const [actionId, setActionId] = useState<string | undefined>();
  // Keep unavailable machine actions visible: a repair the engine refuses is
  // still a real option with a reason, never silently dropped from the list.
  const operations = actions
    .filter((entry) =>
      MACHINE_TOOL.test(`${entry.toolName} ${entry.label}`),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    );
  const machine = machines.find((entry) => entry.id === machineId);
  const action = operations.find((entry) => entry.id === actionId);
  const plan = machinePlan(machine, action);
  const canNext =
    state.step === 0 ? machine !== undefined : action?.available === true;

  const confirm = (): void => {
    if (action === undefined || !action.available || machine === undefined) {
      return;
    }
    const prefill: Record<string, unknown> = {};
    const key = action.propertyKeys.find((entry) =>
      /machine|equipment|implement/.test(entry),
    );
    if (key !== undefined) prefill[key] = machine.id;
    onOpenAction(action.id, prefill);
    onClose();
  };

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Machine care"
      steps={[
        { id: 'machine', label: 'Machine' },
        { id: 'operation', label: 'Operation' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      onConfirm={confirm}
      onClose={onClose}
      canNext={canNext}
      confirmLabel="Open machine form"
      closeLabel="Close"
      preview={
        <PreviewPanel
          state="estimate"
          lines={plan.lines.map((line) => ({
            label: line.label,
            value: line.value,
            ...(line.tone === undefined ? {} : { tone: line.tone }),
          }))}
          note="The form opens with this machine selected. Review the engine cost preview before confirming."
          footer={
            plan.warnings.length === 0 && plan.nextStep === undefined ? null : (
              <div className="space-y-1 text-[11px]">
                {plan.warnings.map((warning) => (
                  <p key={warning} className="text-destructive">
                    {warning}
                  </p>
                ))}
                {plan.nextStep === undefined ? null : (
                  <p className="text-muted-foreground">Next: {plan.nextStep}</p>
                )}
              </div>
            )
          }
        />
      }
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the machine or implement.
          </p>
          {machines.length === 0 ? (
            <p className="text-sm text-muted-foreground">No machines yet.</p>
          ) : (
            <ul className="space-y-0.5">
              {machines.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-pressed={entry.id === machineId}
                    onClick={() => setMachineId(entry.id)}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span>{entry.name ?? 'machine'}</span>
                    <span className="text-[10px] text-muted-foreground">
                      {entry.id}
                    </span>
                    {entry.outOfService === true ? (
                      <span className="text-destructive">out of service</span>
                    ) : null}
                    <span className="ml-auto tabular-nums">
                      {entry.condition === undefined
                        ? 'condition ?'
                        : `${entry.condition}%`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the workshop or sale operation.
          </p>
          {operations.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No machine action is available right now.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1">
              {operations.map((entry) => (
                <Button
                  key={entry.id}
                  size="sm"
                  variant={entry.id === action?.id ? 'default' : 'outline'}
                  aria-pressed={entry.id === action?.id}
                  disabled={!entry.available}
                  title={entry.reason ?? entry.description}
                  onClick={() => setActionId(entry.id)}
                >
                  {entry.label}
                  {entry.available ? null : ' · locked'}
                </Button>
              ))}
            </div>
          )}
          {action === undefined ? null : (
            <p className="text-[11px] text-muted-foreground">
              {action.available
                ? action.description
                : (action.reason ?? action.description)}
            </p>
          )}
        </div>
      )}
    </ChoreWizard>
  );
}
