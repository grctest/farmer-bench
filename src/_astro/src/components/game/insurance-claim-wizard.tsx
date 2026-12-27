import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { PreviewPanel } from '@/components/common/game-flows';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  claimCauses,
  type InsurancePlanInput,
  insurancePlan,
  policyChoices,
  policyInsuredAcres,
} from '@/game/insurance-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { titleCase } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Insurance claim wizard]]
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
  const insuredAcres = policyInsuredAcres(policy);
  const deskPolicy = context.desks?.insurance?.policies.find(
    (entry) => entry.policyId === policy?.id,
  );
  const plantedAcres = deskPolicy?.plantedAcres;
  const acreCap = Math.min(
    insuredAcres ?? Number.POSITIVE_INFINITY,
    plantedAcres ?? Number.POSITIVE_INFINITY,
  );
  const acresValue = Math.min(acres ?? defaultAcres, acreCap);
  const matches = actions.filter((entry) =>
    CLAIM_ACTION.test(`${entry.toolName} ${entry.label}`),
  );
  const cropLoss = matches.find(
    (entry) => entry.toolName === 'report_crop_loss',
  );
  const action =
    (cropLoss?.available === true
      ? cropLoss
      : (matches.find((entry) => entry.available) ?? cropLoss ?? matches[0]));
  const noticeDays = context.desks?.insurance?.claimNoticeDays;
  const input: InsurancePlanInput = {
    policy,
    acres: acresValue,
    cause,
    ...(action === undefined ? {} : { action }),
    ...(noticeDays === undefined ? {} : { claimNoticeDays: noticeDays }),
    ...(deskPolicy?.claimNoticeMet === undefined
      ? {}
      : { claimNoticeMet: deskPolicy.claimNoticeMet }),
    ...(deskPolicy?.claimTimelinessReason === undefined
      ? {}
      : { claimTimelinessReason: deskPolicy.claimTimelinessReason }),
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
            plan.warnings.length === 0 && (action === undefined || action.available) ? null : (
              <div className="space-y-1 text-[11px]">
                {action !== undefined && !action.available ? (
                  <p className="text-destructive">
                    {action.reason ??
                      'This claim action is not available in this phase.'}
                  </p>
                ) : null}
                {plan.duplicateClaim === undefined ? null : (
                  <p className="text-destructive">
                    Already filed - {titleCase(plan.duplicateClaim.key)}:{' '}
                    {plan.duplicateClaim.value}. A second claim is refused
                    until it settles.
                  </p>
                )}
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
              {policies.map((entry) => {
                const crop =
                  entry.fields['cropId'] ??
                  entry.fields['crop'] ??
                  entry.fields['crop_id'];
                const coverage =
                  entry.fields['coverageLevel'] ??
                  entry.fields['coveragePct'] ??
                  entry.fields['coverage'];
                return (
                <li key={`${entry.kind}:${entry.id}`}>
                  <button
                    type="button"
                    title={entry.id}
                    aria-pressed={entry.id === policy?.id}
                    onClick={() => {
                      setPolicyId(entry.id);
                      setAcres(undefined);
                    }}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    {crop === undefined ? null : (
                      <span className="font-medium">
                        {titleCase(String(crop).replaceAll('_', ' '))}
                      </span>
                    )}
                    {coverage === undefined ? null : (
                      <span>
                        {String(coverage).includes('%')
                          ? String(coverage)
                          : `${String(coverage)}% coverage`}
                      </span>
                    )}
                    <span>{entry.label ?? entry.kind}</span>
                    {entry.status === undefined ? null : (
                      <span className="text-muted-foreground">
                        {entry.status}
                      </span>
                    )}
                  </button>
                </li>
                );
              })}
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
              {...(Number.isFinite(acreCap) ? { max: acreCap } : {})}
              className="w-24"
              value={String(acresValue)}
              onChange={(event) =>
                setAcres(
                  Math.min(
                    Math.max(0, Number(event.target.value)),
                    Number.isFinite(acreCap)
                      ? acreCap
                      : Number.POSITIVE_INFINITY,
                  ),
                )
              }
            />
          </label>
          {insuredAcres === undefined ? null : (
            <p className="text-[11px] text-muted-foreground">
              The policy insures {insuredAcres} acres; the claim is bounded to
              that coverage.
            </p>
          )}
          {plantedAcres === undefined ? null : (
            <p className="text-[11px] text-muted-foreground">
              FSA planted evidence reports {plantedAcres} acres; the claim is
              also bounded to the planted acres.
            </p>
          )}
          <label
            htmlFor="claim-note"
            className="flex items-center gap-2 text-xs"
          >
            <span className="text-muted-foreground">Note</span>
            <Input
              id="claim-note"
              placeholder="What happened?"
              maxLength={240}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </label>
          <p className="text-[11px] text-muted-foreground">
            {note.length} / 240 characters
          </p>
        </div>
      )}
    </ChoreWizard>
  );
}
