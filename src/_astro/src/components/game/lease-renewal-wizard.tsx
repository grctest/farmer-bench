import { useReducer, useState } from 'react';
import type { TurnContext } from '@/api/types.ts';
import { ChoreWizard } from '@/components/common/chore-wizard';
import { PreviewPanel } from '@/components/common/game-flows';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { negotiationDesk } from '@/game/desk-views';
import {
  leaseChoices,
  leaseLandlordLabel,
  leaseNegotiations,
  leasePlan,
} from '@/game/lease-plan';
import type { GameActionView } from '@/game/types';
import { initialWizard, wizardReducer } from '@/game/wizard';
import { money, titleCase } from '@/lib/format';

// @lat: [[web-client#Web client#Components#Lease renewal wizard]]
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

/** Prefill only the argument keys the action actually exposes. */
function prefillFrom(
  action: GameActionView | undefined,
  values: readonly (readonly [RegExp, string])[],
): Record<string, unknown> {
  if (action === undefined) return {};
  const prefill: Record<string, unknown> = {};
  for (const key of action.propertyKeys) {
    const match = values.find(([pattern]) => pattern.test(key));
    if (match !== undefined) prefill[key] = match[1];
  }
  return prefill;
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
  const [rentText, setRentText] = useState<string | undefined>(undefined);
  const lease = leases.find((entry) => entry.id === leaseId);
  const rentEntry = Object.entries(lease?.fields ?? {}).find(
    ([key, value]) =>
      /rent/i.test(key) && /cents$/i.test(key) && typeof value === 'number',
  );
  const currentRentCents =
    rentEntry === undefined ? undefined : (rentEntry[1] as number);
  const rentValue =
    rentText ??
    (currentRentCents === undefined ? '' : String(currentRentCents / 100));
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
  const negotiations = leaseNegotiations(
    negotiationDesk(context)?.sessions ?? [],
    lease?.id,
  );
  const actionFor = (toolName: string): GameActionView | undefined =>
    actions.find((entry) => entry.toolName === toolName);
  const openNegotiation = actionFor('open_negotiation');
  const reopenNegotiation = actionFor('reopen_negotiation');
  const makeOffer = actionFor('make_negotiation_offer');
  const settleNegotiation = actionFor('settle_negotiated_lease');
  const withdrawNegotiation = actionFor('withdraw_negotiation');
  const negotiationStatus = actionFor('get_negotiation_status');
  const landlordId =
    typeof lease?.fields['landlordId'] === 'string'
      ? lease.fields['landlordId']
      : undefined;
  const landlordLabel = leaseLandlordLabel(
    lease,
    context.desks?.community?.neighbours ?? [],
    context.records,
  );
  const openPrefill: Record<string, unknown> =
    openNegotiation === undefined || lease === undefined
      ? {}
      : {
          ...prefillFrom(openNegotiation, [
            [/subject.*kind/i, 'lease'],
            [/subject/i, lease.id],
            [/counterparty.*kind/i, 'landlord'],
          ]),
          ...(landlordId === undefined
            ? {}
            : prefillFrom(openNegotiation, [
                [/counterparty.*id/i, landlordId],
              ])),
        };
  const sessionPrefill = (
    action: GameActionView | undefined,
    sessionId: string,
  ): Record<string, unknown> => prefillFrom(action, [[/session/i, sessionId]]);

  const confirm = (): void => {
    if (action === undefined || lease === undefined) return;
    const prefill: Record<string, unknown> = {};
    const leaseKey = action.propertyKeys.find((key) => LEASE_KEY.test(key));
    if (leaseKey !== undefined) prefill[leaseKey] = lease.id;
    const termKey = action.propertyKeys.find((key) => TERM_KEY.test(key));
    if (termKey !== undefined) prefill[termKey] = term;
    const rentKey = action.propertyKeys.find((key) => /rent/i.test(key));
    if (rentKey !== undefined && rentValue.length > 0) {
      const parsed = Number(rentValue);
      if (Number.isFinite(parsed) && parsed >= 0) {
        prefill[rentKey] = /cents/i.test(rentKey)
          ? Math.round(parsed * 100)
          : parsed;
      }
    }
    onOpenAction(action.id, prefill);
    onClose();
  };

  return (
    <ChoreWizard
      roundsLeft={context.session.roundsLeft}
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
      canConfirm={action !== undefined && action.available}
      confirmLabel="Open renewal form"
      closeLabel="Close"
      preview={
        <PreviewPanel
          state="estimate"
          lines={[
            ...plan.lines.map((line) => ({
              label: line.label,
              value: line.value,
              ...(line.tone === undefined ? {} : { tone: line.tone }),
            })),
            ...(landlordLabel === undefined
              ? []
              : [{ label: 'Landlord', value: landlordLabel }]),
          ]}
          note={
            action === undefined
              ? 'No lease action matches right now, so the renewal form cannot be opened.'
              : `${action.label} opens with this lease and a ${term}-year term. The engine settles the real terms.`
          }
          footer={
            <div className="space-y-1 text-[11px]">
              {action !== undefined && !action.available ? (
                <p className="text-destructive">
                  First unmet obligation:{' '}
                  {action.reason ??
                    `${action.label} is not available in this phase.`}
                </p>
              ) : null}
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
                    <span className="font-medium">
                      {entry.label ?? titleCase(entry.kind)}
                    </span>
                    <span
                      className="font-mono text-[10px] text-muted-foreground"
                      title={entry.id}
                    >
                      {entry.id}
                    </span>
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
          {lease === undefined ? null : (
            <label className="block text-[10px] uppercase tracking-wide text-muted-foreground">
              Annual rent ($/season)
              <input
                type="number"
                min={0}
                step="any"
                aria-label="Annual rent in dollars per season"
                className="mt-0.5 w-full rounded border bg-background px-2 py-1 text-xs normal-case tracking-normal"
                value={rentValue}
                onChange={(event) => setRentText(event.target.value)}
              />
              {currentRentCents === undefined ? null : (
                <span className="mt-0.5 block text-[10px] normal-case tracking-normal text-muted-foreground">
                  Current rent {money(currentRentCents)} per season; the engine
                  settles the final terms.
                </span>
              )}
            </label>
          )}
          {lease === undefined ? null : (
            <div className="mt-3 space-y-1 border-t pt-2">
              <h4 className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                Negotiation room
              </h4>
              {negotiations.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No negotiation is on file for this lease. Open one to bargain
                  the rent; the landlord's walk-away price stays hidden until
                  settlement or withdrawal.
                </p>
              ) : (
                <ul className="space-y-1">
                  {negotiations.map((row) => (
                    <li
                      key={row.id}
                      className="space-y-0.5 rounded border p-1.5 text-[11px]"
                    >
                      <div className="flex flex-wrap items-baseline gap-1.5">
                        <span className="font-mono">{row.id}</span>
                        <Badge variant="outline">{row.status}</Badge>
                        <span className="text-muted-foreground">
                          round {row.rounds}
                          {row.maxRounds === undefined
                            ? ''
                            : ` / ${row.maxRounds}`}
                        </span>
                        {row.counterpartyKind === undefined ? null : (
                          <span className="text-muted-foreground">
                            {titleCase(row.counterpartyKind)}
                          </span>
                        )}
                      </div>
                      <p className="text-muted-foreground tabular-nums">
                        {row.latestOfferCents === undefined
                          ? 'No offer yet'
                          : `Latest offer ${money(row.latestOfferCents)}${
                              row.latestBy === undefined
                                ? ''
                                : ` (${row.latestBy})`
                            }`}
                        {row.agreedPriceCents === undefined
                          ? ''
                          : ` · agreed ${money(row.agreedPriceCents)}`}
                        {row.expiresDay === undefined
                          ? ''
                          : ` · expires day ${row.expiresDay}`}
                      </p>
                      {row.bandMinCents === undefined ||
                      row.bandMaxCents === undefined ? (
                        <p className="text-muted-foreground">
                          Accepted band not published - the landlord reviews
                          any offer.
                        </p>
                      ) : (
                        <p className="text-muted-foreground tabular-nums">
                          {row.markCents === undefined
                            ? ''
                            : `Mark ${money(row.markCents)} · `}
                          accepted band {money(row.bandMinCents)} –{' '}
                          {money(row.bandMaxCents)}
                        </p>
                      )}
                      {row.tradeBlockCode === undefined ? null : (
                        <p
                          className="text-destructive"
                          title={row.tradeBlockCode}
                        >
                          Trade blocked:{' '}
                          {titleCase(row.tradeBlockCode.replaceAll('_', ' '))}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-1">
                        {row.canOffer && makeOffer !== undefined ? (
                          <Button
                            size="xs"
                            variant="outline"
                            disabled={!makeOffer.available}
                            title={makeOffer.reason}
                            onClick={() =>
                              onOpenAction(
                                makeOffer.id,
                                sessionPrefill(makeOffer, row.id),
                              )
                            }
                          >
                            Offer
                          </Button>
                        ) : null}
                        {row.canSettle && settleNegotiation !== undefined ? (
                          <Button
                            size="xs"
                            variant="outline"
                            disabled={!settleNegotiation.available}
                            title={settleNegotiation.reason}
                            onClick={() =>
                              onOpenAction(
                                settleNegotiation.id,
                                sessionPrefill(settleNegotiation, row.id),
                              )
                            }
                          >
                            Settle
                          </Button>
                        ) : null}
                        {negotiationStatus === undefined ? null : (
                          <Button
                            size="xs"
                            variant="outline"
                            disabled={!negotiationStatus.available}
                            title={negotiationStatus.reason}
                            onClick={() =>
                              onOpenAction(
                                negotiationStatus.id,
                                sessionPrefill(negotiationStatus, row.id),
                              )
                            }
                          >
                            Status
                          </Button>
                        )}
                        {row.canReopen && reopenNegotiation !== undefined ? (
                          <Button
                            size="xs"
                            variant="outline"
                            disabled={!reopenNegotiation.available}
                            title={reopenNegotiation.reason}
                            onClick={() =>
                              onOpenAction(
                                reopenNegotiation.id,
                                sessionPrefill(reopenNegotiation, row.id),
                              )
                            }
                          >
                            Reopen
                          </Button>
                        ) : null}
                        {row.canOffer && withdrawNegotiation !== undefined ? (
                          <Button
                            size="xs"
                            variant="outline"
                            disabled={!withdrawNegotiation.available}
                            title={
                              withdrawNegotiation.reason ??
                              'Walk away without settling; the session can be reopened.'
                            }
                            onClick={() =>
                              onOpenAction(
                                withdrawNegotiation.id,
                                sessionPrefill(withdrawNegotiation, row.id),
                              )
                            }
                          >
                            Withdraw
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {openNegotiation === undefined ? null : (
                <Button
                  size="xs"
                  variant="outline"
                  disabled={!openNegotiation.available}
                  title={openNegotiation.reason}
                  onClick={() => onOpenAction(openNegotiation.id, openPrefill)}
                >
                  Open negotiation
                </Button>
              )}
            </div>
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
    </ChoreWizard>
  );
}
