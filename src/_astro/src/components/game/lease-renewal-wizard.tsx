import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ActionWizard, PreviewPanel } from '@/components/common/game-flows';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { leaseChoices, leasePlan } from '@/game/lease-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money, titleCase } from '@/lib/format';

const ACTION = /lease|renew|renegoti|sign|terminate|rent/i;
const LEASE_KEY = /lease|agreement|contract/;
const TERM_KEY = /years|term|duration/;
const TERM_FIELD = /term|end|expir|rent|acre|status|renew|notice|days/i;
const TERMS = [1, 3, 5] as const;

type Scalar = string | number | boolean;

function fieldText(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number' && /cents$/i.test(key)) return money(value);
  return String(value);
}

function labelFor(key: string): string {
  return titleCase(key.replace(/([a-z0-9])([A-Z])/g, '$1 $2'));
}

export function LeaseRenewalWizard({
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
  const leases = leaseChoices(context.records);
  const [leaseId, setLeaseId] = useState<string | undefined>(leases[0]?.id);
  const [term, setTerm] = useState<number>(3);
  const lease = leases.find((entry) => entry.id === leaseId);
  const candidates = actions.filter((entry) =>
    ACTION.test(`${entry.toolName} ${entry.label}`),
  );
  const action = candidates.find((entry) => entry.available) ?? candidates[0];
  const plan = leasePlan({
    lease,
    ...(action === undefined ? {} : { action }),
    currentDay: context.session.day,
  });
  const canNext = state.step === 0 ? lease !== undefined : true;
  const termFields = Object.entries(lease?.fields ?? {}).filter(([key]) =>
    TERM_FIELD.test(key),
  );

  const confirm = (): void => {
    if (action === undefined || lease === undefined) return;
    const prefill: Record<string, unknown> = {};
    const leaseKey = action.propertyKeys.find((key) => LEASE_KEY.test(key));
    if (leaseKey !== undefined) prefill[leaseKey] = lease.id;
    const termKey = action.propertyKeys.find((key) => TERM_KEY.test(key));
    if (termKey !== undefined) prefill[termKey] = term;
    onOpenAction(action.id, prefill);
    onClose();
  };

  return (
    <ActionWizard
      title="Lease renewal"
      steps={[
        { id: 'lease', label: 'Lease' },
        { id: 'term', label: 'Term' },
        { id: 'review', label: 'Review' },
      ]}
      activeStep={state.stage === 'preview' ? 2 : state.step}
      stage={state.stage}
      onNext={() => dispatch('next')}
      onBack={() => dispatch('back')}
      {...(action === undefined ? {} : { onConfirm: confirm })}
      onClose={onClose}
      canNext={canNext}
      confirmLabel="Open renewal form"
      closeLabel="Close"
      preview={
        <PreviewPanel
          state="estimate"
          lines={plan.lines.map((line) => ({
            label: line.label,
            value: line.value,
            ...(line.tone === undefined ? {} : { tone: line.tone }),
          }))}
          note={
            action === undefined
              ? 'No lease action matches right now, so the renewal form cannot be opened.'
              : `${action.label} opens with this lease and a ${term}-year term. The engine settles the real terms.`
          }
          footer={
            <div className="space-y-1 text-[11px]">
              {plan.warnings.map((warning) => (
                <p key={warning} className="text-destructive">
                  {warning}
                </p>
              ))}
              <p className="text-muted-foreground">
                Renewal term: {term} {term === 1 ? 'year' : 'years'}
              </p>
            </div>
          }
        />
      }
    >
      {state.step === 0 ? (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Pick the lease, agreement or easement to renew.
          </p>
          {leases.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No lease records on file.
            </p>
          ) : (
            <ul className="space-y-0.5">
              {leases.map((entry) => (
                <li key={`${entry.kind}:${entry.id}`}>
                  <button
                    type="button"
                    aria-pressed={entry.id === lease?.id}
                    onClick={() => setLeaseId(entry.id)}
                    className="flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted aria-pressed:bg-muted"
                  >
                    <span className="font-mono">{entry.id}</span>
                    {entry.label === undefined ? null : (
                      <span className="text-muted-foreground">
                        {entry.label}
                      </span>
                    )}
                    <span className="text-muted-foreground">{entry.kind}</span>
                    {entry.status === undefined ? null : (
                      <Badge variant="outline" className="ml-auto">
                        {entry.status}
                      </Badge>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : state.step === 1 ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Pick the renewal term length.
          </p>
          <div className="flex flex-wrap gap-1">
            {TERMS.map((years) => (
              <Button
                key={years}
                size="sm"
                variant={years === term ? 'default' : 'outline'}
                aria-pressed={years === term}
                onClick={() => setTerm(years)}
              >
                {years} {years === 1 ? 'year' : 'years'}
              </Button>
            ))}
          </div>
          <div>
            <h4 className="mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
              Current term
            </h4>
            {termFields.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No term fields reported for this lease.
              </p>
            ) : (
              <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
                {termFields.map(([key, value]) => (
                  <div key={key} className="contents">
                    <dt className="text-muted-foreground">{labelFor(key)}</dt>
                    <dd className="text-right tabular-nums">
                      {fieldText(key, value)}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">
            Review the renewal preview, then open the form.
          </p>
          {action === undefined ? (
            <p className="text-sm text-muted-foreground">
              No lease action matches this renewal.
            </p>
          ) : null}
        </div>
      )}
    </ActionWizard>
  );
}
