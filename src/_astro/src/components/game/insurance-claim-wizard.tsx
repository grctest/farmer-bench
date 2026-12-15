import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { PreviewPanel } from '@/components/common/game-flows';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  claimCauses,
  type InsurancePlanInput,
  insurancePlan,
  policyChoices,
} from '@/game/insurance-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { ChoreWizard } from '@/components/common/chore-wizard';

// @lat: [[operator-dashboard#Web client#Components#Insurance claim wizard]]
const CLAIM_ACTION = /insur|claim|adjust|file|apprais/i;

export function InsuranceClaimWizard({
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
  const [state, dispatch] = useReducer(wizardReducer, initialWizard(2));
  const policies = policyChoices(context.records);
  const [policyId, setPolicyId] = useState<string | undefined>(policies[0]?.id);
  const [causeId, setCauseId] = useState<string | undefined>(
    claimCauses[0]?.id,
  );
  const [acres, setAcres] = useState<number | undefined>();
  const [note, setNote] = useState('');
  const policy = policies.find((entry) => entry.id === policyId) ?? policies[0];
  const cause = claimCauses.find((entry) => entry.id === causeId);
  const acreField =
    policy === undefined
      ? undefined
      : Object.entries(policy.fields).find(([key]) => /acre/i.test(key));
  const defaultAcres = typeof acreField?.[1] === 'number' ? acreField[1] : 0;
  const acresValue = acres ?? defaultAcres;
  const matches = actions.filter((entry) =>
    CLAIM_ACTION.test(`${entry.toolName} ${entry.label}`),
  );
  const action = matches.find((entry) => entry.available) ?? matches[0];
  const input: InsurancePlanInput = {
    policy,
    acres: acresValue,
    cause,
    ...(action === undefined ? {} : { action }),
  };
  const plan = insurancePlan(input);
  const canNext = state.step === 0 ? policy !== undefined : cause !== undefined;

  const confirm = (): void => {
    if (action === undefined || policy === undefined) return;
    const prefill: Record<string, unknown> = {};
    const pick = (pattern: RegExp, value: unknown): void => {
      const key = action.propertyKeys.find((entry) => pattern.test(entry));
      if (key !== undefined) prefill[key] = value;
    };
    pick(/policy|insurance/i, policy.id);
    pick(/acres/i, acresValue);
    if (note.trim().length > 0) {
      pick(/note|comment|description/i, note.trim());
    }
    onOpenAction(action.id, prefill);
    onClose();
  };

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
      title="Insurance claim"
      steps={[
        { id: 'policy', label: 'Policy' },
        { id: 'incident', label: 'Incident' },
        { id: 'review', label: 'Review' },
      ]}
      activeStep={state.stage === 'preview' ? 2 : state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      {...(action === undefined ? {} : { onConfirm: confirm })}
      onClose={onClose}
      canNext={canNext}
      confirmLabel="Open claim form"
      closeLabel="Close"
      preview={
        <PreviewPanel
          state="estimate"
          lines={plan.lines.map((line) => ({
            label: line.label,
            value: line.value,
            ...(line.tone === undefined ? {} : { tone: line.tone }),
          }))}
          note="The claim form opens with this policy and acreage. The engine prices any indemnity."
          footer={
            plan.warnings.length === 0 ? null : (
              <div className="space-y-1 text-[11px]">
                {plan.warnings.map((warning, index) => (
                  <p key={`${index}-${warning}`} className="text-destructive">
                    {warning}
                  </p>
                ))}
              </div>
            )
          }
        />
      }
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the policy covering the loss.
          </p>
          {policies.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No insurance policy is on file.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {policies.map((entry) => (
                <li key={`${entry.kind}:${entry.id}`}>
                  <button
                    type="button"
                    aria-pressed={entry.id === policy?.id}
                    onClick={() => {
                      setPolicyId(entry.id);
                      setAcres(undefined);
                    }}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-mono">{entry.id}</span>
                    <span>{entry.label ?? entry.kind}</span>
                    {entry.status === undefined ? null : (
                      <span className="text-muted-foreground">
                        {entry.status}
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
            Describe the incident and the acres affected.
          </p>
          <div className="flex flex-wrap gap-1">
            {claimCauses.map((entry) => (
              <Button
                key={entry.id}
                size="sm"
                variant={entry.id === cause?.id ? 'default' : 'outline'}
                aria-pressed={entry.id === cause?.id}
                onClick={() => setCauseId(entry.id)}
              >
                {entry.label}
              </Button>
            ))}
          </div>
          <label
            htmlFor="claim-acres"
            className="flex items-center gap-2 text-xs"
          >
            <span className="text-muted-foreground">Acres</span>
            <Input
              id="claim-acres"
              type="number"
              min={0}
              className="w-24"
              value={String(acresValue)}
              onChange={(event) =>
                setAcres(Math.max(0, Number(event.target.value)))
              }
            />
          </label>
          <label
            htmlFor="claim-note"
            className="flex items-center gap-2 text-xs"
          >
            <span className="text-muted-foreground">Note</span>
            <Input
              id="claim-note"
              placeholder="What happened?"
              maxLength={160}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
        </div>
      )}
    </ChoreWizard>
  );
}
