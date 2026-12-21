import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { PreviewPanel } from '@/components/common/game-flows';
import { Button } from '@/components/ui/button';
import { herdChoices, housingChoices } from '@/game/entity-choices';
import { isSaleAction } from '@/game/herd-plan';
import { animalPlan } from '@/game/season-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';

// @lat: [[web-client#Web client#Components#Animal care wizard]]
export function AnimalCareWizard({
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
  const herds = herdChoices(context);
  const housings = housingChoices(context);
  const [herdId, setHerdId] = useState<string | undefined>(herds[0]?.id);
  const [actionId, setActionId] = useState<string | undefined>();
  // This is a care router: read-only checks and sale verbs do not care for a
  // herd, and offering them first hides the actual husbandry choices. A
  // blocked capability stays in the list with its reason instead of vanishing.
  const operations = actions
    .filter(
      (entry) =>
        entry.verb === 'animals' &&
        entry.readOnly !== true &&
        !isSaleAction(entry.id),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    );
  const herd = herds.find((entry) => entry.id === herdId);
  const action = operations.find((entry) => entry.id === actionId);
  const plan = animalPlan(herd, action, housings);
  const canNext =
    state.step === 0 ? herd !== undefined : action?.available === true;

  const confirm = (): void => {
    if (action === undefined || !action.available) return;
    if (herd === undefined && action.targetEntity === 'herd') return;
    onOpenAction(
      action.id,
      {},
      action.targetEntity === 'herd' ? herd?.id : undefined,
    );
    onClose();
  };

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Animal care"
      steps={[
        { id: 'herd', label: 'Herd' },
        { id: 'operation', label: 'Operation' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      onConfirm={confirm}
      onClose={onClose}
      canNext={canNext}
      confirmLabel="Open herd form"
      closeLabel="Close"
      preview={
        <PreviewPanel
          state="estimate"
          lines={plan.lines.map((line) => ({
            label: line.label,
            value: line.value,
            ...(line.tone === undefined ? {} : { tone: line.tone }),
          }))}
          note="The form opens with this herd selected. Review the engine cost preview before confirming."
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
            Pick the herd or flock you want to work.
          </p>
          {herds.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No herds yet. Buy animals or open the herd form to add one.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {herds.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-pressed={entry.id === herdId}
                    onClick={() => setHerdId(entry.id)}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span>{entry.species ?? 'Herd'}</span>
                    {entry.head === undefined ? null : (
                      <span className="tabular-nums">{entry.head} head</span>
                    )}
                    {entry.flags.length === 0 ? null : (
                      <span className="ml-auto text-destructive">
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
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the animal operation.
          </p>
          {operations.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No animal action is available right now.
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
