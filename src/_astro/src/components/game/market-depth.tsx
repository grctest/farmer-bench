import { Fragment } from 'react';
import {
  MetricGauge,
  MoneyValue,
  RiskBadge,
} from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type {
  BuyerStandingView,
  BuyerTermsView,
  ContractTermsView,
  ElevatorView,
  MarketingView,
  MarketPositionsView,
  SaleableLotView,
} from '@/game/desk-views';
import {
  buyerComparison,
  inspectionGauges,
  lotQuality,
  mixingWarning,
  type QualityTone,
} from '@/game/lot-quality';
import {
  type SettlementDetails,
  type SettlementRow,
  settlementPreview,
} from '@/game/settlement-preview';
import { money } from '@/lib/format';

const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';
const ROW = 'flex flex-wrap items-baseline gap-2 text-xs';
const TABLE_ROW = 'border-t border-border/50 [&>td]:py-1';

function pct(value: number | null | undefined): string {
  return value === undefined || value === null
    ? '—'
    : `${Math.round(value * 100) / 100}%`;
}

const TONE_CLASS: Record<QualityTone, string> = {
  info: '',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-destructive',
  muted: 'text-muted-foreground',
};

export function SaleableLots({
  lots,
  onSell,
  currentDay,
  daysHeld,
  storageLots,
}: {
  lots: readonly SaleableLotView[];
  onSell?: (lot: SaleableLotView) => void;
  currentDay?: number;
  daysHeld?: ReadonlyMap<string, number>;
  storageLots?: ReadonlyMap<
    string,
    {
      readonly storageStructureId?: string;
      readonly holdingWindowExceeded?: boolean;
      readonly siloHeatingRisk?: boolean;
    }
  >;
}) {
  return (
    <div>
      <h3 className={HEADING}>Saleable lots ({lots.length})</h3>
      {lots.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>No saleable lots in storage.</p>
      ) : (
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className={`text-left ${MUTED}`}>
                <th scope="col">Lot</th>
                <th scope="col">Crop</th>
                <th scope="col" className="text-right">
                  Qty
                </th>
                <th scope="col">Grade</th>
                <th scope="col" className="text-right">
                  Net/unit
                </th>
                <th scope="col" className="text-right">
                  Haircut
                </th>
                <th scope="col" className="text-right">
                  Moisture
                </th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {lots.map((lot) => {
                const held = daysHeld?.get(lot.lotId);
                const storage = storageLots?.get(lot.lotId);
                const quality = lotQuality(lot, {
                  ...(held === undefined ? {} : { daysHeld: held }),
                  ...(currentDay === undefined ? {} : { currentDay }),
                  ...(storage === undefined ? {} : { storage }),
                });
                const mixing = mixingWarning(lot);
                return (
                  <Fragment key={lot.lotId}>
                    <tr className={TABLE_ROW}>
                      <td className="font-mono">{lot.lotId}</td>
                      <td>{lot.cropId}</td>
                      <td className="text-right">
                        {lot.quantity} {lot.unit}
                      </td>
                      <td>
                        {lot.grade ?? 'ungraded'}
                        {lot.inspectionRecommended === true ? (
                          <RiskBadge level="medium" />
                        ) : null}
                        {lot.phiViolated ? (
                          <span className="ml-1 text-destructive">PHI</span>
                        ) : null}
                        {lot.wetHoldingHours > 0 ? (
                          <span className="ml-1 text-warning">
                            {lot.wetHoldingHours}h wet
                          </span>
                        ) : null}
                      </td>
                      <td className="text-right">
                        <MoneyValue cents={lot.netQuoteCentsPerUnit} />
                      </td>
                      <td className="text-right">
                        {lot.basePriceCentsPerUnit >
                        lot.netQuoteCentsPerUnit ? (
                          <span className="text-destructive">
                            -
                            {money(
                              lot.basePriceCentsPerUnit -
                                lot.netQuoteCentsPerUnit,
                            )}
                          </span>
                        ) : (
                          <span className="text-success">full</span>
                        )}
                      </td>
                      <td className="text-right">{pct(lot.moisturePct)}</td>
                      <td className="text-right">
                        {onSell === undefined ? null : (
                          <Button
                            size="xs"
                            aria-label={`Sell lot ${lot.lotId}`}
                            onClick={() => onSell(lot)}
                          >
                            Sell
                          </Button>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={8} className="pb-2">
                        {mixing === undefined ? null : (
                          <p className="mb-1 text-[11px] text-warning">
                            {mixing}
                          </p>
                        )}
                        <details>
                          <summary className="cursor-pointer text-[11px] text-muted-foreground">
                            Quality detail
                          </summary>
                          <dl className="mt-1 grid grid-cols-2 gap-x-3 text-[11px]">
                            {quality.map((line) => (
                              <div key={line.label} className="contents">
                                <dt className="text-muted-foreground">
                                  {line.label}
                                </dt>
                                <dd
                                  className={`text-right tabular-nums ${
                                    line.tone === undefined
                                      ? ''
                                      : TONE_CLASS[line.tone]
                                  }`}
                                >
                                  {line.value}
                                  {line.reason === undefined ? null : (
                                    <span className="block text-[10px] text-muted-foreground">
                                      {line.reason}
                                    </span>
                                  )}
                                </dd>
                              </div>
                            ))}
                          </dl>
                          <InspectionPanel lot={lot} />
                        </details>
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {lots.length === 0 ? null : (
        <p className={`mt-1 text-[10px] ${MUTED}`}>
          Net/unit is the engine quote after grade, standing and moisture
          adjustments. Final settlement comes from the elevator ticket.
        </p>
      )}
    </div>
  );
}

function InspectionPanel({ lot }: { lot: SaleableLotView }) {
  const gauges = inspectionGauges(lot);
  return (
    <div className="mt-2 border-t border-border/50 pt-1.5">
      <h4 className={HEADING}>Inspection</h4>
      {gauges.length === 0 ? (
        <p className={`text-[11px] ${MUTED}`}>
          No inspection readings on this lot.
        </p>
      ) : (
        <div className="space-y-1">
          {gauges.map((gauge) => (
            <div key={gauge.label}>
              <MetricGauge
                label={gauge.label}
                value={gauge.value}
                max={gauge.max}
                {...(gauge.unit === undefined ? {} : { unit: gauge.unit })}
                tone={gauge.tone}
              />
              <p className="text-[10px] text-muted-foreground">{gauge.scale}</p>
            </div>
          ))}
        </div>
      )}
      <p className="mt-1 text-[11px]">
        Grade {lot.grade ?? 'ungraded'}
        {lot.gradeDiscountRate === undefined
          ? ''
          : ` · discount ${Math.round(lot.gradeDiscountRate * 10_000) / 100}%`}
      </p>
    </div>
  );
}

export function BuyerBoard({
  standing,
  elevator,
  lot,
}: {
  standing: BuyerStandingView | undefined;
  elevator: ElevatorView | undefined;
  lot?: SaleableLotView;
}) {
  const comparison =
    standing === undefined || lot === undefined
      ? []
      : buyerComparison(lot, standing.counterparties);
  return (
    <div className="space-y-2">
      <h3 className={HEADING}>Buyers & elevator</h3>
      {standing === undefined ? (
        <p className={`text-xs ${MUTED}`}>No buyer standing reported.</p>
      ) : (
        <ul className="space-y-0.5 text-xs">
          {standing.counterparties.map((buyer) => (
            <li key={buyer.counterpartyId} className={ROW}>
              <span className="font-mono">{buyer.counterpartyId}</span>
              <Badge variant="outline">{buyer.band}</Badge>
              <span className="tabular-nums">score {buyer.score}</span>
              <span className={`ml-auto tabular-nums ${MUTED}`}>
                ×{Math.round(buyer.priceMultiplier * 100) / 100}
              </span>
            </li>
          ))}
        </ul>
      )}
      {comparison.length === 0 ? null : (
        <div>
          <h4 className={HEADING}>Net by buyer · estimate</h4>
          <table className="w-full text-xs">
            <thead>
              <tr className={`text-left ${MUTED}`}>
                <th scope="col">Buyer</th>
                <th scope="col">Band</th>
                <th scope="col" className="text-right">
                  Relative
                </th>
                <th scope="col" className="text-right">
                  Net/unit
                </th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {comparison.map((row) => (
                <tr key={row.counterpartyId} className={TABLE_ROW}>
                  <td className="font-mono">{row.counterpartyId}</td>
                  <td>{row.band}</td>
                  <td className="text-right">
                    ×{Math.round(row.relativeMultiplier * 100) / 100}
                  </td>
                  <td className="text-right">
                    <MoneyValue cents={row.netEstimateCents} state="estimate" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={`mt-1 text-[10px] ${MUTED}`}>
            Estimates scale this lot's net quote by each buyer's standing
            multiplier relative to yours; standing is the only modelled
            difference between buyers.
          </p>
        </div>
      )}
      {standing === undefined || standing.feeBands.length === 0 ? null : (
        <div>
          <h4 className={HEADING}>Published fee bands</h4>
          <ul className="space-y-0.5 text-xs">
            {standing.feeBands.map((band) => (
              <li key={`${band.kind}-${band.label}`} className={ROW}>
                <span>{band.label}</span>
                <span className={`ml-auto tabular-nums ${MUTED}`}>
                  {money(band.cents)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {elevator === undefined ? null : (
        <div>
          <h4 className={HEADING}>Elevator queue</h4>
          <div className={ROW}>
            <span>Queue</span>
            <span className="tabular-nums">{elevator.queueDays} days</span>
            <span className={`ml-auto tabular-nums ${MUTED}`}>
              {elevator.bookedUnits}/{elevator.capacityUnits} units booked
            </span>
          </div>
          <ul className="mt-0.5 space-y-0.5 text-xs">
            {elevator.slots.slice(0, 6).map((slot) => (
              <li key={slot.slotId} className={ROW}>
                <span className="font-mono">{slot.elevatorId}</span>
                <span>day {slot.day}</span>
                <span className={`ml-auto tabular-nums ${MUTED}`}>
                  {slot.availableUnits ?? slot.capacityUnits - slot.bookedUnits}{' '}
                  free
                </span>
              </li>
            ))}
          </ul>
          <dl className="mt-1 grid grid-cols-2 gap-x-3 text-xs">
            <dt className={MUTED}>Handling</dt>
            <dd className="text-right tabular-nums">
              {elevator.handlingCentsPerBu === undefined
                ? '—'
                : `${money(elevator.handlingCentsPerBu)}/bu`}
            </dd>
            <dt className={MUTED}>Freight</dt>
            <dd className="text-right tabular-nums">
              {money(elevator.freightCentsPerKm)}/km
            </dd>
            <dt className={MUTED}>Queue cost</dt>
            <dd className="text-right tabular-nums">
              {money(elevator.queueCostCentsPerHour)}/h
            </dd>
          </dl>
        </div>
      )}
    </div>
  );
}

const SETTLEMENT_GROUPS: readonly {
  readonly id: string;
  readonly label: string;
  readonly kinds: readonly SettlementRow['kind'][];
}[] = [
  { id: 'base', label: 'Base price', kinds: ['base'] },
  { id: 'adjustments', label: 'Adjustments', kinds: ['adjustment', 'premium'] },
  { id: 'fees', label: 'Fees', kinds: ['fee'] },
  { id: 'net', label: 'Net', kinds: ['net'] },
];

/**
 * Itemized settlement rows grouped base, adjustments/premiums, fees, net.
 * Estimates carry a text marker, not just a color, and the net row is
 * separated so it reads as the total rather than another fee.
 */
export function SettlementTicketBoard({
  details,
  title = 'Settlement ticket',
}: {
  details: SettlementDetails | undefined;
  title?: string;
}) {
  const lines = settlementPreview(details)?.lines ?? [];
  return (
    <div className="space-y-1">
      <h4 className={HEADING}>{title}</h4>
      {lines.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>
          No settlement lines yet. Preview a sale to itemize the ticket.
        </p>
      ) : (
        <div className="space-y-1 text-xs">
          {SETTLEMENT_GROUPS.map((group) => {
            const rows = lines.filter((line) =>
              group.kinds.includes(line.kind),
            );
            if (rows.length === 0) return null;
            const isNet = group.id === 'net';
            return (
              <div
                key={group.id}
                className={
                  isNet ? 'border-t border-border pt-1 font-semibold' : ''
                }
              >
                <p className={`text-[10px] uppercase tracking-wide ${MUTED}`}>
                  {group.label}
                </p>
                <dl className="space-y-0.5">
                  {rows.map((row, index) => (
                    <div
                      key={`${row.kind}-${row.label}-${index}`}
                      className="flex items-baseline justify-between gap-3"
                    >
                      <dt className="flex items-baseline gap-1">
                        <span>{row.label}</span>
                        {row.estimate ? (
                          <span className="rounded bg-muted px-1 text-[10px] uppercase tracking-wide text-muted-foreground">
                            estimate
                          </span>
                        ) : null}
                      </dt>
                      <dd className="shrink-0 text-right tabular-nums">
                        {row.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function MarketingSignals({
  marketing,
  contracts,
  buyerTerms,
  currentDay,
  settlementDetails,
}: {
  marketing: MarketingView | undefined;
  contracts: ContractTermsView | undefined;
  buyerTerms: BuyerTermsView | undefined;
  currentDay?: number;
  settlementDetails?: SettlementDetails;
}) {
  if (
    marketing === undefined &&
    contracts === undefined &&
    buyerTerms === undefined &&
    settlementDetails === undefined
  ) {
    return null;
  }
  return (
    <div className="space-y-2">
      <h3 className={HEADING}>Marketing signals</h3>
      {marketing === undefined ? null : (
        <div className="space-y-1 text-xs">
          <div className={ROW}>
            <span>Plan</span>
            <span className="tabular-nums">
              {marketing.planStatus ?? 'no plan'}
            </span>
            <span className={`ml-auto ${MUTED}`}>
              {marketing.targets} targets
            </span>
          </div>
          {marketing.adviceSignal === null ? null : (
            <div className="rounded border border-dashed p-1.5">
              <div className={ROW}>
                <span className="font-mono">
                  {marketing.adviceSignal.sourceId}
                </span>
                <Badge variant="outline">{marketing.adviceSignal.topic}</Badge>
                <span className="ml-auto text-[10px] uppercase text-muted-foreground">
                  estimate
                </span>
              </div>
              <p className="mt-0.5">
                {marketing.adviceSignal.kind} signal{' '}
                <span className="font-medium tabular-nums">
                  {marketing.adviceSignal.value}
                </span>{' '}
                ± {marketing.adviceSignal.errorBand}
              </p>
              <p className={MUTED}>
                accuracy {Math.round(marketing.adviceSignal.accuracy * 100)}% ·
                bias {marketing.adviceSignal.bias} · expires day{' '}
                {marketing.adviceSignal.expiresDay}
                {currentDay !== undefined &&
                currentDay > marketing.adviceSignal.expiresDay
                  ? ' · stale'
                  : ''}
              </p>
              {marketing.adviceSignal.conflictOfInterest ? (
                <p className="text-warning">Advisor may profit from this.</p>
              ) : null}
            </div>
          )}
          {marketing.forecasts.slice(0, 4).map((forecast) => (
            <div key={forecast.id} className={ROW}>
              <span className="font-mono">{forecast.id}</span>
              <span>{forecast.topic}</span>
              <span className="tabular-nums">
                {forecast.forecastValue} over {forecast.horizonDays}d
              </span>
              <span className={`ml-auto ${MUTED}`}>
                {forecast.resolved
                  ? forecast.error === null
                    ? 'resolved'
                    : `error ${forecast.error}`
                  : 'open'}
              </span>
            </div>
          ))}
        </div>
      )}
      {contracts === undefined ? null : (
        <div className="space-y-0.5 text-xs">
          <div className={ROW}>
            <span>Settlement receipts</span>
            <span className={`ml-auto tabular-nums ${MUTED}`}>
              {money(contracts.settlementReceiptsCents)}
            </span>
          </div>
          {contracts.blacklistedBuyers.length === 0 ? null : (
            <p className="text-destructive">
              Blacklisted: {contracts.blacklistedBuyers.join(', ')}
            </p>
          )}
          {contracts.defaultMarkers.length === 0 ? null : (
            <p className="text-destructive">
              Defaults: {contracts.defaultMarkers.join(', ')}
            </p>
          )}
          {contracts.feeBands.map((band) => (
            <div key={band.kind} className={ROW}>
              <span>{band.kind}</span>
              <span className={`ml-auto tabular-nums ${MUTED}`}>
                {money(band.centsPerBu)}/bu
              </span>
            </div>
          ))}
          <p className={MUTED}>
            Appeal evidence{' '}
            {contracts.appealEvidenceReady ? 'ready' : 'missing'}
          </p>
        </div>
      )}
      {buyerTerms === undefined ? null : (
        <div className={ROW}>
          <span>Buyer terms</span>
          <Badge variant="outline">
            {buyerTerms.standingBand ?? 'unrated'}
          </Badge>
          <span className={`ml-auto ${MUTED}`}>
            ×{Math.round(buyerTerms.priceMultiplier * 100) / 100}
          </span>
        </div>
      )}
      {settlementDetails === undefined ? null : (
        <SettlementTicketBoard details={settlementDetails} />
      )}
    </div>
  );
}

function sliceFacts(value: unknown, prefix = ''): [string, string][] {
  if (typeof value === 'number') {
    return [[prefix, /cents/i.test(prefix) ? money(value) : String(value)]];
  }
  if (typeof value === 'string' || typeof value === 'boolean') {
    return [[prefix, String(value)]];
  }
  if (Array.isArray(value)) {
    return [[prefix, `${value.length} row${value.length === 1 ? '' : 's'}`]];
  }
  if (typeof value !== 'object' || value === null) return [];
  const facts: [string, string][] = [];
  for (const [key, entry] of Object.entries(value)) {
    if (facts.length >= 12) break;
    facts.push(...sliceFacts(entry, prefix === '' ? key : `${prefix}.${key}`));
  }
  return facts;
}

/** Renders a bounded engine-shaped slice as labelled facts. */
export function EngineSlice({
  title,
  value,
}: {
  title: string;
  value: unknown;
}) {
  const facts = sliceFacts(value);
  if (facts.length === 0) return null;
  return (
    <div>
      <h4 className={HEADING}>{title}</h4>
      <dl className="grid grid-cols-2 gap-x-3 text-xs">
        {facts.map(([key, text]) => (
          <div key={key} className="contents">
            <dt className="truncate text-muted-foreground" title={key}>
              {key}
            </dt>
            <dd className="text-right tabular-nums">{text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function PositionBook({
  positions,
}: {
  positions: MarketPositionsView | undefined;
}) {
  if (positions === undefined) return null;
  const { futures, options } = positions;
  if (futures.length === 0 && options.length === 0) {
    return (
      <div>
        <h3 className={HEADING}>Positions & options</h3>
        <p className={`text-xs ${MUTED}`}>
          No open futures or option positions.
        </p>
      </div>
    );
  }
  const marginRisk = futures.filter((position) => position.marginCallRisk);
  return (
    <div className="space-y-2">
      <h3 className={HEADING}>Positions & options</h3>
      {marginRisk.length === 0 ? null : (
        <p className="rounded border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs text-destructive">
          Margin call risk on{' '}
          {marginRisk.map((position) => position.id).join(', ')}. Add margin or
          reduce the position before liquidation.
        </p>
      )}
      {futures.length === 0 ? null : (
        <ul className="space-y-1 text-xs">
          {futures.map((position) => (
            <li key={position.id} className="rounded border p-1.5">
              <div className={ROW}>
                <span className="font-mono">{position.id}</span>
                <span>{position.cropId}</span>
                <Badge variant="outline">{position.side}</Badge>
                <span className="tabular-nums">{position.quantityBu} bu</span>
                {position.marginCallRisk ? <RiskBadge level="high" /> : null}
              </div>
              <dl className="mt-1 grid grid-cols-2 gap-x-3">
                <dt className={MUTED}>Entry / mark</dt>
                <dd className="text-right tabular-nums">
                  {money(position.entryPriceCents)} /{' '}
                  {money(position.markCents)}
                </dd>
                <dt className={MUTED}>Unrealized</dt>
                <dd className="text-right tabular-nums">
                  <MoneyValue
                    cents={position.unrealizedCents}
                    state={position.marginCallRisk ? 'estimate' : 'settled'}
                  />
                </dd>
                <dt className={MUTED}>Margin</dt>
                <dd className="text-right tabular-nums">
                  {money(position.marginCents)}
                </dd>
              </dl>
              <MetricGauge
                label="Margin cover"
                value={
                  position.marginCents <= 0
                    ? 0
                    : Math.min(
                        100,
                        Math.round(
                          (position.marginAssetCents / position.marginCents) *
                            100,
                        ),
                      )
                }
                tone={position.marginCallRisk ? 'danger' : 'success'}
              />
            </li>
          ))}
        </ul>
      )}
      {options.length === 0 ? null : (
        <ul className="space-y-1 text-xs">
          {options.map((option) => (
            <li key={option.id} className="rounded border p-1.5">
              <div className={ROW}>
                <span className="font-mono">{option.id}</span>
                <span>{option.cropId}</span>
                <Badge variant="outline">
                  {option.side} {option.kind}
                </Badge>
                <span className="tabular-nums">
                  {option.quantity} @ {money(option.strikeCentsPerUnit)}
                </span>
                <span className={`ml-auto ${MUTED}`}>{option.status}</span>
              </div>
              <div className={`mt-0.5 ${ROW}`}>
                <span className={MUTED}>Premium</span>
                <span className="tabular-nums">
                  {money(option.premiumCentsPerUnit)}
                </span>
                <span className={MUTED}>Mark</span>
                <span className="tabular-nums">
                  {option.markValueCents === null
                    ? 'unmarked'
                    : money(option.markValueCents)}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export interface MarketEventRow {
  readonly id: string;
  readonly eventId: string;
  readonly name: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly expiresDay?: number;
  readonly phasesRemaining?: number;
  readonly affectedSystems: readonly string[];
}

/** Active market-moving events with their remaining window, or an empty state. */
export function MarketEventBoard({
  events,
  spikeMultiplier,
}: {
  events: readonly MarketEventRow[];
  spikeMultiplier?: number;
}) {
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className={HEADING}>Market events</h3>
        {spikeMultiplier === undefined ? null : (
          <Badge variant="outline" className="ml-auto tabular-nums">
            price ×{spikeMultiplier}
          </Badge>
        )}
      </div>
      {events.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>No active market events.</p>
      ) : (
        <ul className="space-y-1 text-xs">
          {events.map((event) => (
            <li key={event.id} className="flex flex-wrap items-baseline gap-2">
              <Badge
                variant={
                  event.severity === 'high'
                    ? 'destructive'
                    : event.severity === 'medium'
                      ? 'secondary'
                      : 'outline'
                }
              >
                {event.severity}
              </Badge>
              <span className="font-medium">{event.name}</span>
              {event.expiresDay === undefined ? null : (
                <span className={`ml-auto tabular-nums ${MUTED}`}>
                  {event.expiresDay === 0
                    ? 'expires this phase'
                    : `${event.expiresDay}d left`}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export interface FuturesCurveRow {
  readonly cropId: string;
  readonly spotCents: number;
  readonly points: readonly {
    readonly deliveryDay: number;
    readonly daysAhead: number;
    readonly quoteCents: number;
  }[];
}

/** Forward curve per crop: spot plus deferred quotes from the engine. */
export function FuturesCurveBoard({
  curves,
}: {
  curves: readonly FuturesCurveRow[];
}) {
  return (
    <div className="space-y-1">
      <h3 className={HEADING}>Futures curve</h3>
      {curves.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>No futures quotes published.</p>
      ) : (
        <div className="overflow-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className={`text-left ${MUTED}`}>
                <th scope="col">Crop</th>
                <th scope="col" className="text-right">
                  Spot
                </th>
                {[
                  ...new Set(
                    curves.flatMap((curve) =>
                      curve.points.map((point) => point.daysAhead),
                    ),
                  ),
                ]
                  .sort((left, right) => left - right)
                  .map((days) => (
                    <th key={days} scope="col" className="text-right">
                      +{days}d
                    </th>
                  ))}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {curves.map((curve) => (
                <tr key={curve.cropId} className="border-t">
                  <td className="font-mono">{curve.cropId}</td>
                  <td className="text-right">{money(curve.spotCents)}</td>
                  {[
                    ...new Set(
                      curves.flatMap((entry) =>
                        entry.points.map((point) => point.daysAhead),
                      ),
                    ),
                  ]
                    .sort((left, right) => left - right)
                    .map((days) => {
                      const point = curve.points.find(
                        (entry) => entry.daysAhead === days,
                      );
                      return (
                        <td key={days} className="text-right">
                          {point === undefined ? '–' : money(point.quoteCents)}
                        </td>
                      );
                    })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className={`text-[10px] ${MUTED}`}>
        Quotes are the engine's forward marks; carry and seasonality are not
        recomputed here.
      </p>
    </div>
  );
}
