import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { PreviewPanel } from '@/components/common/game-flows';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { asRecord } from '@/game/format';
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
  const deskPolicies = context.desks?.insurance?.policies ?? [];
  const policies =
    deskPolicies.length === 0
      ? policyChoices(context.records)
      : deskPolicies.map((policy) => ({
          id: policy.policyId,
          kind: 'insurance_policy',
          label: `${titleCase(policy.unitStructure)} unit`,
          status: policy.status,
          fields: {
            cropId: policy.cropId ?? 'unknown',
            insuredAcres: policy.insuredAcres,
            coverageLevel: Math.round(policy.coverageLevel * 100),
            guaranteeCents: policy.guaranteeCents,
            premiumCents: policy.premiumCents,
          },
        }));
  const [policyId, setPolicyId] = useState<string | undefined>(policies[0]?.id);
  const [causeId, setCauseId] = useState<string | undefined>(
    claimCauses[0]?.id,
  );
  const [acres, setAcres] = useState<number | undefined>();
  const [note, setNote] = useState('');
  const [fieldId, setFieldId] = useState<string | undefined>();
  const fieldOptions = context.fields.map((raw, index) => {
    const row = asRecord(raw);
    const id =
      typeof row['id'] === 'string'
        ? row['id']
        : typeof row['fieldId'] === 'string'
          ? row['fieldId']
          : `field-${index + 1}`;
    const crop = typeof row['crop'] === 'string' ? row['crop'] : undefined;
    return { id, crop };
  });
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
    ...(deskPolicy?.claimNoticeHoursLeft === undefined
      ? {}
      : { claimNoticeHoursLeft: deskPolicy.claimNoticeHoursLeft }),
    ...(deskPolicy?.claimNoticeMet === undefined
      ? {}
      : { claimNoticeMet: deskPolicy.claimNoticeMet }),
    ...(deskPolicy?.claimDocumentsComplete === undefined
      ? {}
      : { claimDocumentsComplete: deskPolicy.claimDocumentsComplete }),
    ...(deskPolicy?.claimTimelinessReason === undefined
      ? {}
      : { claimTimelinessReason: deskPolicy.claimTimelinessReason }),
  };
  const plan = insurancePlan(input);
  const claimBlocked = plan.claimBlock !== undefined;
  const canNext = state.step === 0 ? policy !== undefined : cause !== undefined;

  const confirm = (): void => {
    if (action === undefined || policy === undefined || claimBlocked) return;
    const prefill: Record<string, unknown> = {};
    const pick = (pattern: RegExp, value: unknown): void => {
      const key = action.propertyKeys.find((entry) => pattern.test(entry));
      if (key !== undefined) prefill[key] = value;
    };
    pick(/policy|insurance/i, policy.id);
    pick(/acres/i, acresValue);
    if (cause !== undefined) {
      pick(/cause/i, cause.id);
    }
    if (fieldId !== undefined) {
      pick(/field/i, fieldId);
    }
    if (note.trim().length > 0) {
      pick(/note|comment|description/i, note.trim());
    }
    onOpenAction(action.id, prefill);
    dispatch('confirm');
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
      nextBlockedReason={
        state.step === 0
          ? policy === undefined
            ? 'Pick a policy first.'
            : undefined
          : cause === undefined
            ? 'Pick a cause for the loss.'
            : undefined
      }
      canConfirm={!claimBlocked}
      confirmLabel="Open claim form"
      closeLabel="Close"
      receipt={
        <div className="space-y-1 text-xs">
          <p className="font-medium">Claim form opened</p>
          <p className="text-muted-foreground">
            {policy?.label ?? policy?.kind ?? 'Policy'} · {acresValue} ac
            {cause === undefined ? '' : ` · ${cause.label}`}
            {fieldId === undefined ? '' : ` · field ${fieldId}`}
          </p>
          <p className="text-muted-foreground">
            The engine posts the claim and any indemnity after the adjuster
            hold.
          </p>
          {(() => {
            const moneyLines = plan.lines.filter((line) =>
              /deductible|coinsurance|premium|indemnity/i.test(line.label),
            );
            if (moneyLines.length === 0) return null;
            return (
              <ul className="space-y-0.5 text-muted-foreground">
                {moneyLines.map((line) => (
                  <li
                    key={line.label}
                    className="flex justify-between gap-2"
                  >
                    <span>{line.label}</span>
                    <span className="tabular-nums">{line.value}</span>
                  </li>
                ))}
              </ul>
            );
          })()}
        </div>
      }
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
                {plan.claimBlock === undefined ? null : (
                  <p role="alert" className="text-destructive">
                    Claiming is refused: {plan.claimBlock.message}
                  </p>
                )}
                {plan.warnings
                  .filter((warning) => warning !== plan.claimBlock?.message)
                  .map((warning, index) => (
                    <p
                      key={`${index}-${warning}`}
                      className="text-destructive"
                    >
                      {warning}
                    </p>
                  ))}
                {(() => {
                  const appeal = actions.find(
                    (entry) =>
                      entry.toolName === 'appeal_insurance_denial' &&
                      entry.available,
                  );
                  if (appeal === undefined) return null;
                  return (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        const prefill: Record<string, unknown> = {};
                        const key = appeal.propertyKeys.find((entry) =>
                          /policy/i.test(entry),
                        );
                        if (key !== undefined && policy !== undefined) {
                          prefill[key] = policy.id;
                        }
                        onOpenAction(appeal.id, prefill);
                      }}
                    >
                      {appeal.label}
                    </Button>
                  );
                })()}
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
            <div className="space-y-1">
              {(() => {
                const groups = new Map<string, typeof policies>();
                for (const entry of policies) {
                  const crop =
                    entry.fields['cropId'] ??
                    entry.fields['crop'] ??
                    entry.fields['crop_id'];
                  const key =
                    typeof crop === 'string' && crop.length > 0
                      ? titleCase(crop.replaceAll('_', ' '))
                      : 'Other coverage';
                  groups.set(key, [...(groups.get(key) ?? []), entry]);
                }
                return [...groups.entries()].map(([groupName, entries]) => (
                  <section key={groupName} className="space-y-0.5">
                    <h4 className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                      {groupName}
                    </h4>
                    <ul className="space-y-0.5">
              {entries.map((entry) => {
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
                  </section>
                ));
              })()}
            </div>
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
          {fieldOptions.length === 0 ? null : (
            <label className="flex items-center gap-2 text-xs">
              <span className="text-muted-foreground">Field</span>
              <select
                aria-label="Field for the claim"
                className="rounded border bg-background px-2 py-1 text-xs"
                value={fieldId ?? ''}
                onChange={(event) =>
                  setFieldId(event.target.value || undefined)
                }
              >
                <option value="">No field</option>
                {fieldOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.id}
                    {option.crop === undefined ? '' : ` · ${option.crop}`}
                  </option>
                ))}
              </select>
            </label>
          )}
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
