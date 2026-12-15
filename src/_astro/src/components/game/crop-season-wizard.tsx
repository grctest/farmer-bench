import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { PreviewPanel } from '@/components/common/game-flows';
import { Button } from '@/components/ui/button';
import { fieldHistoryRow } from '@/game/crop-plan';
import { fieldChoices } from '@/game/entity-choices';
import { asRecord } from '@/game/format.ts';
import { plantBackGate } from '@/game/pest-plan';
import { cropPlan } from '@/game/season-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { ChoreWizard } from '@/components/common/chore-wizard';

// @lat: [[operator-dashboard#Web client#Components#Crop season wizard]]
export function CropSeasonWizard({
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
  const fields = fieldChoices(context);
  const [fieldId, setFieldId] = useState<string | undefined>(fields[0]?.id);
  const [actionId, setActionId] = useState<string | undefined>();
  const operations = actions.filter(
    (entry) => entry.verb === 'crops' && entry.available,
  );
  const field = fields.find((entry) => entry.id === fieldId);
  const action = operations.find((entry) => entry.id === actionId);
  const cropEntry =
    field?.crop === undefined
      ? undefined
      : context.crops.find(
          (entry) => asRecord(entry)['cropId'] === field.crop,
        );
  const history =
    field === undefined
      ? undefined
      : fieldHistoryRow(context.desks?.crop?.fieldHistory, field.id);
  const plantBack = plantBackGate(
    asRecord(asRecord(context.observation)['v6'])['labelGateInputs'],
  );
  const plan = cropPlan(field, action, {
    ...(cropEntry === undefined ? {} : { crop: cropEntry }),
    ...(history === undefined ? {} : { history }),
    plantBack,
  });
  const canNext = state.step === 0 ? field !== undefined : action !== undefined;

  const confirm = (): void => {
    if (field === undefined || action === undefined) return;
    onOpenAction(action.id, {}, field.id);
    onClose();
  };

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Crop season"
      steps={[
        { id: 'field', label: 'Field' },
        { id: 'operation', label: 'Operation' },
      ]}
      activeStep={state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      onConfirm={confirm}
      onClose={onClose}
      canNext={canNext}
      confirmLabel="Open field form"
      closeLabel="Close"
      preview={
        <PreviewPanel
          state="estimate"
          lines={plan.lines.map((line) => ({
            label: line.label,
            value: line.value,
            ...(line.tone === undefined ? {} : { tone: line.tone }),
          }))}
          note="The form opens with this field selected. Review the engine cost preview before confirming."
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
            Pick the field you want to work.
          </p>
          {fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">No fields yet.</p>
          ) : (
            <ul className="space-y-0.5">
              {fields.map((entry) => (
                <li key={entry.id}>
                  <button
                    type="button"
                    aria-pressed={entry.id === fieldId}
                    onClick={() => setFieldId(entry.id)}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-mono">{entry.id}</span>
                    <span>{entry.crop ?? 'fallow'}</span>
                    {entry.stage === undefined ? null : (
                      <span className="text-muted-foreground">
                        {entry.stage}
                      </span>
                    )}
                    <span className="ml-auto tabular-nums">
                      {entry.acres} ac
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
            Pick the field operation.
          </p>
          {operations.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No field action is available right now.
            </p>
          ) : (
            <div className="flex flex-wrap gap-1">
              {operations.map((entry) => (
                <Button
                  key={entry.id}
                  size="sm"
                  variant={entry.id === action?.id ? 'default' : 'outline'}
                  aria-pressed={entry.id === action?.id}
                  title={entry.description}
                  onClick={() => setActionId(entry.id)}
                >
                  {entry.label}
                </Button>
              ))}
            </div>
          )}
          {action === undefined ? null : (
            <p className="text-[11px] text-muted-foreground">
              {action.description}
            </p>
          )}
        </div>
      )}
    </ChoreWizard>
  );
}
