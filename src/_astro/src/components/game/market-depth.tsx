import { type FocusEvent, Fragment, type ReactNode, useState } from 'react';
import {
  List,
  type RowComponentProps,
  useDynamicRowHeight,
  useListRef,
} from 'react-window';
import {
  MetricGauge,
  MoneyValue,
  RiskBadge,
} from '@/components/common/game-ui';
import { ReceiptSeal } from '@/components/game/receipt-celebration';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type {
  BuyerStandingView,
  BuyerTermsView,
  CounterpartyStandingView,
  CustomHireDeskView,
  ElevatorView,
  MarketingView,
  MarketPositionsView,
  OptionContractOfferView,
  OutletQuoteView,
  SaleableLotView,
  SettlementReceiptBoardView,
  SettlementReceiptView,
} from '@/game/desk-views';
import {
  buyerComparison,
  inspectionGauges,
  lotQuality,
  mixingWarning,
  projectedSaleValueCents,
  type QualityTone,
} from '@/game/lot-quality';
import {
  type SettlementDetails,
  type SettlementRow,
  settlementPreview,
} from '@/game/settlement-preview';
import { toolLabel } from '@/game/tool-labels';
import { money, titleCase } from '@/lib/format';
import { BUYER_UNPUBLISHED, buyerFacts, buyerSuspension } from './buyer-card';

// @lat: [[web-client#Web client#Components#Market depth boards]]
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';
const MUTED = 'text-muted-foreground';
const ROW = 'flex flex-wrap items-baseline gap-2 text-xs';
const TABLE_ROW = 'border-t border-border/50 [&>td]:py-1';

/** A counterparty id is reference material; the surface names the buyer. */
function counterpartyName(counterpartyId: string): string {
  return titleCase(counterpartyId.replaceAll('_', ' '));
}

/**
 * Lists above this many rows switch to a virtualized viewport; below it the
 * plain markup stays exactly as it was (and is fully server rendered).
 */
export const VIRTUALIZE_AT = 50;

/**
 * Row-focus scrolling for virtualized lists: when a control inside a row takes
 * focus, scroll that row back into view. Without it the browser would try to
 * scroll the (possibly unmounted) focused element itself and lose the row.
 */
export function useRowFocusScroll() {
  const listRef = useListRef(null);
  const onRowFocus = (event: FocusEvent<HTMLElement>): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const position = target
      .closest('[aria-posinset]')
      ?.getAttribute('aria-posinset');
    if (position === null || position === undefined) return;
    const index = Number(position) - 1;
    if (Number.isInteger(index) && index >= 0) {
      listRef.current?.scrollToRow({ index });
    }
  };
  return { listRef, onRowFocus };
}

function pct(value: number | null | undefined): string {
  return value === undefined || value === null
    ? 'not tested'
    : `${Math.round(value * 100) / 100}%`;
}

/** Wet-holding hours left on a lot's published shelf window, when it has one. */
function wetShelfHoursLeft(lot: SaleableLotView): number | undefined {
  if (lot.wetHoldingLimitHours === null) return undefined;
  if (lot.wetHoldingLimitHours === undefined) return undefined;
  return Math.max(0, lot.wetHoldingLimitHours - lot.wetHoldingHours);
}

const TONE_CLASS: Record<QualityTone, string> = {
  info: '',
  success: 'text-success',
  warning: 'text-warning',
  danger: 'text-destructive',
  muted: 'text-muted-foreground',
};

type StorageLotFlags = {
  readonly storageStructureId?: string;
  readonly holdingWindowExceeded?: boolean;
  readonly siloHeatingRisk?: boolean;
};

type LotRowProps = {
  lots: readonly SaleableLotView[];
  onSell?: (lot: SaleableLotView) => void;
  currentDay?: number;
  daysHeld?: ReadonlyMap<string, number>;
  storageLots?: ReadonlyMap<string, StorageLotFlags>;
  outletMatrix?: readonly OutletQuoteView[];
};

function lotRowKey(index: number, data: LotRowProps): string {
  return data.lots[index]?.lotId ?? String(index);
}

function lotQualityLines(
  lot: SaleableLotView,
  currentDay?: number,
  daysHeld?: ReadonlyMap<string, number>,
  storageLots?: ReadonlyMap<string, StorageLotFlags>,
) {
  const held = daysHeld?.get(lot.lotId);
  const storage = storageLots?.get(lot.lotId);
  return lotQuality(lot, {
    ...(held === undefined ? {} : { daysHeld: held }),
    ...(currentDay === undefined ? {} : { currentDay }),
    ...(storage === undefined ? {} : { storage }),
  });
}

function OutletMatrixPanel({
  outlets,
}: {
  outlets: readonly OutletQuoteView[];
}) {
  if (outlets.length === 0) return null;
  return (
    <details className="mt-1">
      <summary className={`cursor-pointer text-[11px] ${MUTED}`}>
        Outlet matrix · {outlets.length} outlet
        {outlets.length === 1 ? '' : 's'}
      </summary>
      <table className="mt-1 w-full text-[11px]">
        <thead>
          <tr className={`text-left ${MUTED}`}>
            <th scope="col">Outlet</th>
            <th scope="col">Type</th>
            <th scope="col" className="text-right">
              Premium
            </th>
            <th scope="col" className="text-right">
              Net/unit
            </th>
            <th scope="col" className="text-right">
              Capacity left
            </th>
            <th scope="col">Gate</th>
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {outlets.map((outlet) => (
            <tr
              key={`${outlet.lotId}-${outlet.channelId}`}
              className={TABLE_ROW}
            >
              <td>{outlet.name}</td>
              <td>{outlet.channelType}</td>
              <td className="text-right">
                {outlet.effectivePremiumPct === 0
                  ? '—'
                  : `${outlet.effectivePremiumPct > 0 ? '+' : ''}${Math.round(outlet.effectivePremiumPct * 10) / 10}%`}
              </td>
              <td className="text-right">
                <MoneyValue cents={outlet.netCentsPerUnit} state="estimate" />
              </td>
              <td className="text-right">
                {outlet.remainingCapacity === undefined ||
                outlet.remainingCapacity === null
                  ? '—'
                  : `${outlet.remainingCapacity} ${outlet.unit}`}
                {outlet.soldToday === undefined ||
                outlet.soldToday === 0 ? null : (
                  <span className={`block text-[10px] ${MUTED}`}>
                    {outlet.soldToday} sold today
                  </span>
                )}
              </td>
              <td>
                {outlet.gateSatisfied
                  ? 'open'
                  : outlet.gradeAccepted === false
                    ? 'grade rejected'
                    : outlet.certificationRequired === undefined ||
                        outlet.certificationRequired === null
                      ? 'blocked'
                      : `needs ${outlet.certificationRequired}`}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`mt-0.5 text-[10px] ${MUTED}`}>
        Estimates from the same channel premium, grade and certification rules
        the sale path applies; the spot row is the lot quote above.
      </p>
    </details>
  );
}

function LotDetail({
  lot,
  quality,
  mixing,
  outlets,
}: {
  lot: SaleableLotView;
  quality: ReturnType<typeof lotQuality>;
  mixing: string | undefined;
  outlets?: readonly OutletQuoteView[];
}) {
  return (
    <>
      {mixing === undefined ? null : (
        <p className="mb-1 text-[11px] text-warning">{mixing}</p>
      )}
      <p className="mb-1 text-[11px] text-muted-foreground">
        Projected sale value{' '}
        <span className="tabular-nums">
          {money(projectedSaleValueCents(lot))}
        </span>{' '}
        <span className="rounded bg-muted px-1 text-[10px] uppercase tracking-wide">
          estimate
        </span>{' '}
        - the settlement ticket is the final word.
      </p>
      {lot.dockagePct === undefined ? null : (
        <p className="mb-1 text-[11px] text-muted-foreground">
          Dockage {Math.round(lot.dockagePct * 10_000) / 100}% · about{' '}
          {Math.round(lot.quantity * lot.dockagePct)} {lot.unit} of this lot is
          docked
          {lot.unit === 'bu'
            ? ''
            : ' (the elevator measures dockage in bushels, so this is the lot-unit equivalent)'}
          . Elevator defect results are not published here; these are pre-haul
          lot readings.
        </p>
      )}
      {lot.cropQualityOutlook === undefined ? null : (
        <p className="mb-1 text-[11px] text-muted-foreground">
          Storage outlook:{' '}
          {[
            lot.cropQualityOutlook.potatoGradeDecision === undefined
              ? undefined
              : `potato grade ${lot.cropQualityOutlook.potatoGradeDecision}`,
            lot.cropQualityOutlook.potatoHoldingWindowDays === undefined
              ? undefined
              : `holding window ${lot.cropQualityOutlook.potatoHoldingWindowDays}d`,
            lot.cropQualityOutlook.potatoCellarRotSharePct === undefined
              ? undefined
              : `cellar rot ${lot.cropQualityOutlook.potatoCellarRotSharePct}%`,
            lot.cropQualityOutlook.sugarBeetStorability === undefined
              ? undefined
              : `storability ${lot.cropQualityOutlook.sugarBeetStorability}`,
            lot.cropQualityOutlook.germinationDecayPctPer30Days === undefined
              ? undefined
              : `germination decay ${lot.cropQualityOutlook.germinationDecayPctPer30Days}%/30d`,
            lot.cropQualityOutlook.projectedGerminationPct === undefined
              ? undefined
              : `projected germination ${lot.cropQualityOutlook.projectedGerminationPct}%`,
          ]
            .filter((part): part is string => part !== undefined)
            .join(' · ')}
          .
        </p>
      )}
      <details>
        <summary className="cursor-pointer text-[11px] text-muted-foreground">
          Quality detail
        </summary>
        <dl className="mt-1 grid grid-cols-2 gap-x-3 text-[11px]">
          {quality.map((line) => (
            <div key={line.label} className="contents">
              <dt className="text-muted-foreground">{line.label}</dt>
              <dd
                className={`text-right tabular-nums ${
                  line.tone === undefined ? '' : TONE_CLASS[line.tone]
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
      <OutletMatrixPanel outlets={outlets ?? []} />
    </>
  );
}

function LotGrade({ lot, cause }: { lot: SaleableLotView; cause?: string }) {
  return (
    <>
      {lot.grade ?? 'ungraded'}
      {lot.flowerGrade === undefined ||
      lot.flowerGrade === null ||
      lot.flowerGrade === lot.grade ? null : (
        <span className="ml-1 text-muted-foreground">
          flower grade {lot.flowerGrade}
        </span>
      )}
      {lot.unknownGrade === true ? (
        <span
          className="ml-1 text-warning"
          title="Grade not in the published haircut table; the default haircut was applied."
        >
          unlisted
        </span>
      ) : null}
      {lot.inspectionRecommended === true ? <RiskBadge level="medium" /> : null}
      {lot.phiViolated ? (
        <span className="ml-1 text-destructive">PHI</span>
      ) : null}
      {lot.sellable === false ? (
        <span
          className="ml-1 text-warning"
          title={lot.blockedReason ?? 'No sale path for this lot'}
        >
          not sellable
        </span>
      ) : null}
      {lot.pledged === true ? (
        <span
          className="ml-1 text-warning"
          title={
            lot.payoffReady === true
              ? 'Pledged collateral with a payoff posted - release the lien to sell.'
              : 'Pledged collateral - pay off the lien to sell this lot.'
          }
        >
          pledged
        </span>
      ) : null}
      {lot.wetHoldingHours > 0 ? (
        <span className="ml-1 text-warning">{lot.wetHoldingHours}h wet</span>
      ) : null}
      {cause === undefined ? null : (
        <span className="ml-1 text-warning">{cause}</span>
      )}
    </>
  );
}

/** The first warning or danger factor, so the row names its cause inline. */
function gradeCause(
  quality: ReturnType<typeof lotQuality>,
): string | undefined {
  return quality.find(
    (line) => line.tone === 'warning' || line.tone === 'danger',
  )?.label;
}

function Haircut({ lot }: { lot: SaleableLotView }) {
  return lot.basePriceCentsPerUnit > lot.netQuoteCentsPerUnit ? (
    <span className="text-destructive">
      -{money(lot.basePriceCentsPerUnit - lot.netQuoteCentsPerUnit)}
    </span>
  ) : (
    <span className="text-success">full</span>
  );
}

/** The market close behind a lot's quote, flagged when it is not today's. */
function QuoteAgeBadge({ lot }: { lot: SaleableLotView }) {
  if (lot.quoteAgeDays === undefined || lot.quoteDay === undefined) return null;
  if (lot.quoteAgeDays === 0) {
    return (
      <span
        className={`ml-1 text-[10px] ${MUTED}`}
        title={`Quoted on day ${lot.quoteDay}.`}
      >
        quote day {lot.quoteDay}
      </span>
    );
  }
  return (
    <Badge
      variant="destructive"
      className="ml-1 text-[10px]"
      title={`Quoted on day ${lot.quoteDay}; ${lot.quoteAgeDays} day(s) old.`}
    >
      stale · {lot.quoteAgeDays}d
    </Badge>
  );
}

function SaleableLotRow({
  index,
  lots,
  onSell,
  currentDay,
  daysHeld,
  storageLots,
  outletMatrix,
  style,
  ariaAttributes,
}: RowComponentProps<LotRowProps>) {
  const lot = lots[index];
  if (lot === undefined) return null;
  const quality = lotQualityLines(lot, currentDay, daysHeld, storageLots);
  const mixing = mixingWarning(lot);
  const outlets = outletMatrix?.filter((row) => row.lotId === lot.lotId);
  const saleBlocked =
    (lot.pledged === true && lot.lienReleased !== true) ||
    lot.sellable === false;
  const heldDays = daysHeld?.get(lot.lotId);
  const wetShelfHours = wetShelfHoursLeft(lot);
  return (
    <li
      {...ariaAttributes}
      style={style}
      className="border-t border-border/50 px-1 py-1"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <span title={lot.lotId}>Lot {index + 1}</span>
        <span>{titleCase(lot.cropId)}</span>
        <span className="tabular-nums">
          {lot.quantity} {lot.unit}
        </span>
        <span>
          <LotGrade lot={lot} cause={gradeCause(quality)} />
          <QuoteAgeBadge lot={lot} />
        </span>
        <span className="tabular-nums">
          <MoneyValue cents={lot.netQuoteCentsPerUnit} />
        </span>
        <span className="tabular-nums">
          <Haircut lot={lot} />
        </span>
        <span className="tabular-nums">{pct(lot.moisturePct)}</span>
        <span className="tabular-nums">
          {heldDays === undefined ? 'held —' : `held ${heldDays}d`}
        </span>
        {wetShelfHours === undefined ? null : (
          <span className="tabular-nums">{wetShelfHours}h wet shelf</span>
        )}
        {onSell === undefined ? null : (
          <Button
            size="xs"
            className="ml-auto"
            aria-label={`Sell lot ${lot.lotId}`}
            disabled={saleBlocked}
            title={
              saleBlocked
                ? (lot.blockedReason ??
                  'Pledged collateral - pay off the lien to sell this lot.')
                : undefined
            }
            onClick={() => onSell(lot)}
          >
            Sell
          </Button>
        )}
      </div>
      <LotDetail
        lot={lot}
        quality={quality}
        mixing={mixing}
        {...(outlets === undefined ? {} : { outlets })}
      />
    </li>
  );
}

export function SaleableLots({
  lots,
  onSell,
  currentDay,
  daysHeld,
  storageLots,
  gradeLadder,
  outletMatrix,
}: {
  lots: readonly SaleableLotView[];
  onSell?: (lot: SaleableLotView) => void;
  currentDay?: number;
  daysHeld?: ReadonlyMap<string, number>;
  storageLots?: ReadonlyMap<string, StorageLotFlags>;
  gradeLadder?: readonly { readonly grade: string; readonly rate: number }[];
  outletMatrix?: readonly OutletQuoteView[];
}) {
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: 68,
    key: lots.length,
  });
  const { listRef, onRowFocus } = useRowFocusScroll();
  return (
    <div>
      <h3 className={HEADING}>Saleable lots ({lots.length})</h3>
      {lots.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>
          Nothing to sell yet. Harvest, milk or finish an animal, and the lot
          will appear here.
        </p>
      ) : lots.length > VIRTUALIZE_AT ? (
        <List
          tagName="ul"
          className="max-h-64 text-xs"
          style={{ maxHeight: 256 }}
          rowCount={lots.length}
          rowHeight={rowHeight}
          rowComponent={SaleableLotRow}
          rowProps={{
            lots,
            ...(onSell === undefined ? {} : { onSell }),
            ...(currentDay === undefined ? {} : { currentDay }),
            ...(daysHeld === undefined ? {} : { daysHeld }),
            ...(storageLots === undefined ? {} : { storageLots }),
            ...(outletMatrix === undefined ? {} : { outletMatrix }),
          }}
          rowKey={lotRowKey}
          defaultHeight={256}
          overscanCount={3}
          listRef={listRef}
          onFocus={onRowFocus}
        />
      ) : (
        <div className="max-h-64 overflow-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className={`text-left ${MUTED}`}>
                <th scope="col">Lot</th>
                <th scope="col">Product</th>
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
                <th scope="col" className="text-right">
                  Held
                </th>
                <th
                  scope="col"
                  className="text-right"
                  title="Wet holding hours left before spoilage risk"
                >
                  Wet shelf
                </th>
                <th scope="col" />
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {lots.map((lot, index) => {
                const quality = lotQualityLines(
                  lot,
                  currentDay,
                  daysHeld,
                  storageLots,
                );
                const mixing = mixingWarning(lot);
                const rowSaleBlocked =
                  (lot.pledged === true && lot.lienReleased !== true) ||
                  lot.sellable === false;
                const heldDays = daysHeld?.get(lot.lotId);
                const wetShelfHours = wetShelfHoursLeft(lot);
                return (
                  <Fragment key={lot.lotId}>
                    <tr className={TABLE_ROW}>
                      <td title={lot.lotId}>Lot {index + 1}</td>
                      <td>{titleCase(lot.cropId)}</td>
                      <td className="text-right">
                        {lot.quantity} {lot.unit}
                      </td>
                      <td>
                        <LotGrade lot={lot} cause={gradeCause(quality)} />
                        <QuoteAgeBadge lot={lot} />
                      </td>
                      <td className="text-right">
                        <MoneyValue cents={lot.netQuoteCentsPerUnit} />
                      </td>
                      <td className="text-right">
                        <Haircut lot={lot} />
                      </td>
                      <td className="text-right">{pct(lot.moisturePct)}</td>
                      <td className="text-right">
                        {heldDays === undefined ? '—' : `${heldDays}d`}
                      </td>
                      <td className="text-right">
                        {wetShelfHours === undefined
                          ? '—'
                          : `${wetShelfHours}h`}
                      </td>
                      <td className="text-right">
                        {onSell === undefined ? null : (
                          <Button
                            size="xs"
                            aria-label={`Sell lot ${lot.lotId}`}
                            disabled={rowSaleBlocked}
                            title={
                              rowSaleBlocked
                                ? (lot.blockedReason ??
                                  'Pledged collateral - pay off the lien to sell this lot.')
                                : undefined
                            }
                            onClick={() => onSell(lot)}
                          >
                            Sell
                          </Button>
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={10} className="pb-2">
                        <LotDetail
                          lot={lot}
                          quality={quality}
                          mixing={mixing}
                          {...(outletMatrix === undefined
                            ? {}
                            : {
                                outlets: outletMatrix.filter(
                                  (row) => row.lotId === lot.lotId,
                                ),
                              })}
                        />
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
          adjustments - an estimate, not the ticket. Final settlement comes from
          the elevator ticket; the price advice card sits under Marketing
          signals.
        </p>
      )}
      {gradeLadder === undefined || gradeLadder.length === 0 ? null : (
        <p className={`mt-1 text-[10px] ${MUTED}`}>
          Grade ladder:{' '}
          {gradeLadder
            .map(
              (row) => `${row.grade} ${Math.round(row.rate * 10_000) / 100}%`,
            )
            .join(' · ')}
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
              {gauge.safeBand === undefined ? null : (
                <p className="text-[10px] text-muted-foreground">
                  crop safe band {gauge.safeBand}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
      {lot.testWeightLbPerBu === null ? (
        <p className="mt-1 text-[11px] text-muted-foreground">
          Test weight: not reported on this lot.
        </p>
      ) : null}
      <p className="mt-1 text-[11px]">
        Grade {lot.grade ?? 'ungraded'}
        {lot.flowerGrade === undefined ||
        lot.flowerGrade === null ||
        lot.flowerGrade === lot.grade
          ? ''
          : ` · flower grade ${lot.flowerGrade}`}
        {lot.gradeDiscountRate === undefined
          ? ''
          : ` · discount ${Math.round(lot.gradeDiscountRate * 10_000) / 100}%`}
        {lot.unknownGrade === true ? ' · unlisted grade, default haircut' : ''}
      </p>
    </div>
  );
}

type BuyerRowProps = {
  buyers: readonly CounterpartyStandingView[];
  receivableByBuyer?: ReadonlyMap<string, number>;
};

type BuyerComparisonRow = ReturnType<typeof buyerComparison>[number];

const COMPARISON_COLUMNS =
  'grid grid-cols-[minmax(0,1.2fr)_repeat(6,minmax(0,0.6fr))] gap-2';

type ComparisonRowProps = {
  rows: readonly BuyerComparisonRow[];
  suspendedIds: ReadonlySet<string>;
  bestId?: string;
};

function comparisonRowKey(index: number, data: ComparisonRowProps): string {
  return data.rows[index]?.counterpartyId ?? String(index);
}

function ComparisonRow({
  index,
  rows,
  suspendedIds,
  bestId,
  style,
  ariaAttributes,
}: RowComponentProps<ComparisonRowProps>) {
  const row = rows[index];
  if (row === undefined) return null;
  const suspended = suspendedIds.has(row.counterpartyId);
  return (
    <li
      {...ariaAttributes}
      style={style}
      className={`${COMPARISON_COLUMNS} border-t border-border/50 py-1 tabular-nums ${
        suspended ? MUTED : ''
      }`}
    >
      <span className="truncate" title={row.counterpartyId}>
        Buyer #{index + 1}
        {suspended ? ' · suspended' : ''}
        {row.counterpartyId === bestId ? ' · best net' : ''}
      </span>
      <span className="truncate">{row.band}</span>
      <span className="text-right">{row.score}</span>
      <span className="text-right">
        ×{Math.round(row.priceMultiplier * 100) / 100}
      </span>
      <span className="text-right">
        ×{Math.round(row.relativeMultiplier * 100) / 100}
      </span>
      <span className="text-right">
        {row.termsMultiplier === undefined
          ? '—'
          : `×${Math.round(row.termsMultiplier * 100) / 100}`}
      </span>
      <span
        className="text-right"
        title={
          row.deliveryMissPenaltyCents === undefined
            ? 'Net after standing and payment terms (estimate).'
            : `Net after standing and terms, less the ${row.deliveryMissPenaltyCents}¢ delivery-miss penalty (estimate).`
        }
      >
        <MoneyValue cents={row.netAfterTermsCents} state="estimate" />
      </span>
    </li>
  );
}

function buyerRowKey(index: number, data: BuyerRowProps): string {
  return data.buyers[index]?.counterpartyId ?? String(index);
}

function BuyerRow({
  index,
  buyers,
  receivableByBuyer,
  style,
  ariaAttributes,
}: RowComponentProps<BuyerRowProps>) {
  const buyer = buyers[index];
  if (buyer === undefined) return null;
  const suspension = buyerSuspension(buyer);
  const facts = buyerFacts(buyer, receivableByBuyer?.get(buyer.counterpartyId));
  return (
    <li
      {...ariaAttributes}
      style={style}
      className={`rounded border border-border/50 p-1.5 text-xs ${
        suspension === undefined ? '' : MUTED
      }`}
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <span title={buyer.counterpartyId}>Buyer {index + 1}</span>
        <Badge variant="outline">{buyer.band}</Badge>
        {suspension === undefined ? null : (
          <Badge variant="destructive">{suspension}</Badge>
        )}
        <span className={`ml-auto tabular-nums ${MUTED}`}>
          ×{Math.round(buyer.priceMultiplier * 100) / 100}
        </span>
      </div>
      <dl className="mt-1 grid grid-cols-2 gap-x-3 text-[11px]">
        {facts.map((fact) => (
          <div key={fact.label} className="contents">
            <dt className="text-muted-foreground">{fact.label}</dt>
            <dd
              className={`text-right tabular-nums ${
                fact.missing === true ? MUTED : ''
              }`}
            >
              {fact.value}
            </dd>
          </div>
        ))}
      </dl>
      <p className={`mt-1 text-[10px] ${MUTED}`}>
        {BUYER_UNPUBLISHED.map(
          (item) => `${item.field}: Not published (${item.reason}).`,
        ).join(' ')}
      </p>
    </li>
  );
}

export function BuyerBoard({
  standing,
  elevator,
  lot,
  suspended,
  receivableByBuyer,
}: {
  standing: BuyerStandingView | undefined;
  elevator: ElevatorView | undefined;
  lot?: SaleableLotView;
  suspended?: readonly string[];
  receivableByBuyer?: ReadonlyMap<string, number>;
}) {
  const [hideSuspended, setHideSuspended] = useState(false);
  const suspendedIds = new Set(suspended ?? []);
  const allBuyers = standing?.counterparties ?? [];
  const buyers = hideSuspended
    ? allBuyers.filter((buyer) => !suspendedIds.has(buyer.counterpartyId))
    : allBuyers;
  const rowHeight = useDynamicRowHeight({
    defaultRowHeight: 104,
    key: buyers.length,
  });
  const { listRef, onRowFocus } = useRowFocusScroll();
  const comparison = (
    standing === undefined || lot === undefined
      ? []
      : [...buyerComparison(lot, standing.counterparties)].sort(
          (left, right) =>
            Number(suspendedIds.has(left.counterpartyId)) -
              Number(suspendedIds.has(right.counterpartyId)) ||
            right.netEstimateCents - left.netEstimateCents,
        )
  ).filter((row) => !hideSuspended || !suspendedIds.has(row.counterpartyId));
  const bestOpen = comparison.find(
    (row) => !suspendedIds.has(row.counterpartyId),
  );
  const bestSuspended = comparison.find((row) =>
    suspendedIds.has(row.counterpartyId),
  );
  const openBuyers = standing?.counterparties.filter(
    (buyer) => !suspendedIds.has(buyer.counterpartyId),
  );
  return (
    <div className="space-y-2">
      <h3 className={HEADING}>Buyers & elevator</h3>
      {suspendedIds.size === 0 ? null : (
        <label className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <input
            type="checkbox"
            checked={hideSuspended}
            onChange={(event) => setHideSuspended(event.target.checked)}
          />
          Exclude suspended buyers
        </label>
      )}
      {standing === undefined ? (
        <p className={`text-xs ${MUTED}`}>No buyer standing reported.</p>
      ) : (
        <>
          <List
            tagName="ul"
            className="text-xs"
            style={{ maxHeight: 384 }}
            rowCount={buyers.length}
            rowHeight={rowHeight}
            rowComponent={BuyerRow}
            rowProps={{
              buyers,
              ...(receivableByBuyer === undefined ? {} : { receivableByBuyer }),
            }}
            rowKey={buyerRowKey}
            defaultHeight={384}
            overscanCount={3}
            listRef={listRef}
            onFocus={onRowFocus}
          />
          {openBuyers !== undefined && openBuyers.length === 0 ? (
            <p className="text-xs text-warning">
              Every buyer is suspended. Use the cull or disposal route (Manage
              livestock) or clear the default first.
            </p>
          ) : null}
        </>
      )}
      {comparison.length === 0 ? null : (
        <div>
          <h4 className={HEADING}>Net by buyer · estimate</h4>
          {bestOpen === undefined ? null : (
            <p className="text-[11px] text-muted-foreground">
              Buyer brand: {bestOpen.counterpartyId} · {bestOpen.band} · score{' '}
              {bestOpen.score} · ×{bestOpen.priceMultiplier} — tops the net
              estimate today.
            </p>
          )}
          {lot === undefined ? null : (
            <p className={`text-[10px] ${MUTED}`}>
              Price stamp: {titleCase(lot.cropId)} base{' '}
              {money(lot.basePriceCentsPerUnit)}/{lot.unit}
              {lot.netQuoteCentsPerUnit === lot.basePriceCentsPerUnit
                ? ''
                : ` · lot quote ${money(lot.netQuoteCentsPerUnit)}/${lot.unit}`}
              {lot.quoteDay === undefined ? '' : ` · day ${lot.quoteDay} close`}
              .
            </p>
          )}
          {comparison.length > VIRTUALIZE_AT ? (
            <div className="text-xs">
              <div
                className={`${COMPARISON_COLUMNS} border-b pb-1 text-muted-foreground`}
              >
                <span>Buyer</span>
                <span>Band</span>
                <span className="text-right">Score</span>
                <span className="text-right">Standing</span>
                <span className="text-right">Relative</span>
                <span className="text-right">Terms</span>
                <span className="text-right">Net/unit</span>
              </div>
              <List
                tagName="ul"
                aria-label="Buyer comparison"
                style={{ maxHeight: 320 }}
                rowCount={comparison.length}
                rowHeight={28}
                rowComponent={ComparisonRow}
                rowProps={{
                  rows: comparison,
                  suspendedIds,
                  ...(bestOpen === undefined
                    ? {}
                    : { bestId: bestOpen.counterpartyId }),
                }}
                rowKey={comparisonRowKey}
                defaultHeight={320}
                overscanCount={4}
              />
            </div>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className={`text-left ${MUTED}`}>
                  <th scope="col">Buyer</th>
                  <th scope="col">Band</th>
                  <th scope="col" className="text-right">
                    Score
                  </th>
                  <th scope="col" className="text-right">
                    Standing
                  </th>
                  <th scope="col" className="text-right">
                    Relative
                  </th>
                  <th scope="col" className="text-right">
                    Terms
                  </th>
                  <th scope="col" className="text-right">
                    Net/unit
                  </th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {comparison.map((row, index) => (
                  <tr
                    key={row.counterpartyId}
                    className={`${TABLE_ROW} ${
                      suspendedIds.has(row.counterpartyId) ? MUTED : ''
                    }`}
                  >
                    <td title={row.counterpartyId}>
                      Buyer #{index + 1}
                      {suspendedIds.has(row.counterpartyId)
                        ? ' · suspended'
                        : ''}
                      {bestOpen?.counterpartyId === row.counterpartyId
                        ? ' · best net'
                        : ''}
                    </td>
                    <td>{row.band}</td>
                    <td className="text-right">{row.score}</td>
                    <td className="text-right">
                      ×{Math.round(row.priceMultiplier * 100) / 100}
                    </td>
                    <td className="text-right">
                      ×{Math.round(row.relativeMultiplier * 100) / 100}
                    </td>
                    <td className="text-right">
                      {row.termsMultiplier === undefined
                        ? '—'
                        : `×${Math.round(row.termsMultiplier * 100) / 100}`}
                    </td>
                    <td className="text-right">
                      <MoneyValue
                        cents={row.netAfterTermsCents}
                        state="estimate"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {bestOpen === undefined ? null : (
            <p className="mt-1 text-[10px]">
              Best open buyer:{' '}
              <span title={bestOpen.counterpartyId}>
                {counterpartyName(bestOpen.counterpartyId)}
              </span>{' '}
              at{' '}
              <MoneyValue cents={bestOpen.netEstimateCents} state="estimate" />{' '}
              per unit
              {bestSuspended === undefined
                ? '.'
                : `; ${counterpartyName(bestSuspended.counterpartyId)} is suspended, so clear the block before selling there.`}
            </p>
          )}
          <p className={`mt-1 text-[10px] ${MUTED}`}>
            Estimates scale this lot's net quote by each buyer's standing
            multiplier relative to yours; standing is the only modelled
            difference between buyers. Hauling, commission, shrink and drying
            settle at the ticket.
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
            <span className="tabular-nums">
              {elevator.queueDays === undefined
                ? 'Not published'
                : `${elevator.queueDays} days`}
            </span>
            {elevator.queueWaitDays === undefined ||
            elevator.queueWaitDays === null ? null : (
              <span className="tabular-nums">
                next slot in {elevator.queueWaitDays}d
                {elevator.queueWaitHours === undefined ||
                elevator.queueWaitHours === null
                  ? ''
                  : ` (${elevator.queueWaitHours}h)`}
              </span>
            )}
            <span className={`ml-auto tabular-nums ${MUTED}`}>
              {elevator.bookedUnits === undefined ||
              elevator.capacityUnits === undefined
                ? 'bookings not published'
                : `${elevator.bookedUnits}/${elevator.capacityUnits} units booked`}
            </span>
          </div>
          <ul className="mt-0.5 space-y-0.5 text-xs">
            {elevator.slots.slice(0, 6).map((slot) => (
              <li key={slot.slotId} className={ROW}>
                <span title={slot.elevatorId}>
                  {counterpartyName(slot.elevatorId)}
                </span>
                <span>day {slot.day}</span>
                {slot.farmBookedUnits === undefined ? null : (
                  <span className={MUTED}>{slot.farmBookedUnits} yours</span>
                )}
                {slot.ownerId === undefined || slot.ownerId === null ? null : (
                  <span className={`text-[10px] ${MUTED}`} title={slot.ownerId}>
                    owner {counterpartyName(slot.ownerId)}
                  </span>
                )}
                <span className={`ml-auto tabular-nums ${MUTED}`}>
                  {slot.availableUnits ?? slot.capacityUnits - slot.bookedUnits}{' '}
                  free
                </span>
              </li>
            ))}
          </ul>
          {elevator.bookedUnitsByOwner === undefined ||
          elevator.bookedUnitsByOwner.length === 0 ? null : (
            <div className="mt-1">
              <h5 className={HEADING}>Elevator owner shares</h5>
              <table className="w-full text-xs">
                <thead>
                  <tr className={`text-left ${MUTED}`}>
                    <th scope="col">Owner</th>
                    <th scope="col" className="text-right">
                      Units
                    </th>
                    <th scope="col" className="text-right">
                      Share
                    </th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {elevator.bookedUnitsByOwner.map((owner) => (
                    <tr key={owner.ownerId} className={TABLE_ROW}>
                      <td title={owner.ownerId}>
                        {counterpartyName(owner.ownerId)}
                      </td>
                      <td className="text-right">{owner.bookedUnits}</td>
                      <td className="text-right">
                        {Math.round(owner.sharePct * 10) / 10}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <dl className="mt-1 grid grid-cols-2 gap-x-3 text-xs">
            <dt className={MUTED}>Handling</dt>
            <dd className="text-right tabular-nums">
              {elevator.handlingCentsPerBu === undefined
                ? '—'
                : `${money(elevator.handlingCentsPerBu)}/bu`}
            </dd>
            <dt className={MUTED}>Freight</dt>
            <dd className="text-right tabular-nums">
              {elevator.freightCentsPerKm === undefined
                ? 'Not published'
                : `${money(elevator.freightCentsPerKm)}/km`}
            </dd>
            <dt className={MUTED}>Queue cost</dt>
            <dd className="text-right tabular-nums">
              {elevator.queueCostCentsPerHour === undefined
                ? 'Not published'
                : `${money(elevator.queueCostCentsPerHour)}/h`}
            </dd>
            <dt className={MUTED}>Operating hours</dt>
            <dd className="text-right tabular-nums">
              {elevator.operatingHoursPerDay === undefined
                ? 'Not published'
                : `${elevator.operatingHoursPerDay} h/day`}
            </dd>
            <dt className={MUTED}>Delivery slots</dt>
            <dd className="text-right">
              {elevator.deliverySlots === undefined ||
              elevator.deliverySlots.length === 0
                ? 'Not published'
                : elevator.deliverySlots.join(', ')}
            </dd>
          </dl>
          <p className={`mt-1 text-[10px] ${MUTED}`}>
            Deliveries outside the operating hours are refused, so book a slot
            above before hauling.
          </p>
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
  { id: 'memo', label: 'Memo - not cash', kinds: ['memo'] },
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

/** One-line receipt text for clipboard, journal or inbox copy. */
export function settlementReceiptText(receipt: SettlementReceiptView): string {
  return [
    `Settlement ${receipt.ticketId}`,
    `lot ${receipt.lotId}`,
    `Y${receipt.yearIndex} day ${receipt.day}`,
    `net ${money(receipt.netCents)}`,
    ...(receipt.appliedGrade === undefined
      ? []
      : [`grade ${receipt.appliedGrade}`]),
    ...(receipt.harvestGrade === undefined ||
    receipt.harvestGrade === receipt.appliedGrade
      ? []
      : [`harvest grade ${receipt.harvestGrade}`]),
    ...(receipt.workOrderId === undefined
      ? []
      : [`work order ${receipt.workOrderId}`]),
    ...(receipt.lines ?? []).map(
      (line) =>
        `${titleCase(line.label.replaceAll('_', ' '))} ${money(line.amountCents)}`,
    ),
  ].join(' · ');
}

/** Readable label for a persisted ticket line (`grade_discount` -> `Grade discount`). */
function receiptLineLabel(label: string): string {
  return titleCase(label.replaceAll('_', ' '));
}

/** Itemized ticket lines on one persisted receipt, when the receipt carries them. */
function ReceiptLines({ receipt }: { receipt: SettlementReceiptView }) {
  if (receipt.lines === undefined || receipt.lines.length === 0) return null;
  return (
    <dl className="mt-1 space-y-0.5 border-t border-border/40 pt-1 text-[11px]">
      {receipt.lines.map((line, index) => (
        <div
          key={`${line.label}-${index}`}
          className="flex items-baseline justify-between gap-2"
        >
          <dt className={MUTED}>{receiptLineLabel(line.label)}</dt>
          <dd className="shrink-0 text-right tabular-nums">
            {money(line.amountCents)}
          </dd>
        </div>
      ))}
      {receipt.grossCents === undefined ? null : (
        <div className="flex items-baseline justify-between gap-2">
          <dt className={MUTED}>Gross</dt>
          <dd className="shrink-0 text-right tabular-nums">
            {money(receipt.grossCents)}
          </dd>
        </div>
      )}
      {receipt.deductionsCents === undefined ? null : (
        <div className="flex items-baseline justify-between gap-2">
          <dt className={MUTED}>Deductions</dt>
          <dd className="shrink-0 text-right tabular-nums">
            {money(receipt.deductionsCents)}
          </dd>
        </div>
      )}
    </dl>
  );
}

/**
 * Persisted post-commit receipts. The engine stores the posted net only, so
 * line items and the estimate behind each posting are named as not published
 * instead of being rebuilt from the preview.
 */
export function SettlementReceiptBoard({
  board,
}: {
  board: SettlementReceiptBoardView | undefined;
}) {
  if (board === undefined) return null;
  const latest = board.receipts[0];
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className={HEADING}>Settlement receipts</h3>
        <span className={`ml-auto text-[10px] tabular-nums ${MUTED}`}>
          {board.receipts.length} posted · {money(board.totalCents)}
        </span>
      </div>
      {board.receipts.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>
          No settlement receipts persisted yet.
        </p>
      ) : (
        <ul className="space-y-1 text-xs">
          {board.receipts.map((receipt) => (
            <li
              key={receipt.ticketId}
              className="rounded border border-border/50 p-1.5"
            >
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-mono">{receipt.ticketId}</span>
                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden">
                  <span className="scale-50">
                    <ReceiptSeal ok />
                  </span>
                </span>
                {latest?.ticketId === receipt.ticketId ? (
                  <Badge variant="secondary">latest</Badge>
                ) : null}
                <span className="ml-auto tabular-nums">
                  {money(receipt.netCents)}
                </span>
              </div>
              <p className={MUTED}>
                Lot {receipt.lotId} · Y{receipt.yearIndex} day {receipt.day}
                {receipt.workOrderId === undefined
                  ? ''
                  : ` · ${receipt.workOrderId}`}
              </p>
              {receipt.appliedGrade === undefined &&
              receipt.harvestGrade === undefined ? null : (
                <p className={MUTED}>
                  Grade{' '}
                  {receipt.appliedGrade === undefined
                    ? 'not published'
                    : receipt.appliedGrade}
                  {receipt.harvestGrade === undefined
                    ? ''
                    : receipt.harvestGrade === receipt.appliedGrade
                      ? ' · same as harvest'
                      : ` · harvest ${receipt.harvestGrade}`}
                </p>
              )}
              <ReceiptLines receipt={receipt} />
              <div className="mt-0.5 flex flex-wrap gap-1">
                <button
                  type="button"
                  className="rounded border px-1.5 py-0.5 text-[10px] hover:bg-muted"
                  onClick={() =>
                    void navigator.clipboard?.writeText(
                      settlementReceiptText(receipt),
                    )
                  }
                >
                  Copy receipt
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {board.truncated === true ? (
        <p className={`text-[10px] ${MUTED}`}>
          Older receipts are not shown; the board is bounded.
        </p>
      ) : null}
      {board.unpublished?.map((item) => (
        <p key={item.field} className={`text-[10px] ${MUTED}`}>
          {item.field}: Not published ({item.reason})
        </p>
      ))}
    </div>
  );
}

export function CustomHireBoard({
  customHire,
  onOpenTool,
}: {
  customHire: CustomHireDeskView | undefined;
  onOpenTool?: (tool: string, prefill?: Record<string, unknown>) => void;
}) {
  const offers = customHire?.offers ?? [];
  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className={HEADING}>Custom hire</h3>
        {customHire === undefined ? null : (
          <span className={`ml-auto text-[10px] tabular-nums ${MUTED}`}>
            standing {customHire.buyerStanding}
            {customHire.capCents === null
              ? ' · cap not published'
              : ` · cap ${money(customHire.capCents)}`}
          </span>
        )}
      </div>
      {offers.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>
          No custom-work offers published. Post one to sell idle equipment and
          crew time.
        </p>
      ) : (
        <ul className="space-y-1 text-xs">
          {offers.map((offer) => (
            <li
              key={offer.offerId}
              className="flex flex-wrap items-baseline gap-2 rounded border border-border/50 p-1.5"
            >
              <span className="font-medium" title={offer.offerId}>
                Custom work offer
              </span>
              {offer.licenceRequired ? (
                <Badge variant="secondary">licence required</Badge>
              ) : null}
              <span className="tabular-nums">{money(offer.rateCents)}</span>
              <span className={MUTED}>{offer.units} units</span>
              {onOpenTool === undefined ? null : (
                <Button
                  size="sm"
                  variant="outline"
                  className="ml-auto h-6"
                  onClick={() =>
                    onOpenTool(offer.enablingTool, { offerId: offer.offerId })
                  }
                >
                  Record the job
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {customHire === undefined || onOpenTool === undefined ? null : (
        <Button
          size="sm"
          variant="outline"
          className="h-6"
          onClick={() => onOpenTool(customHire.enablingTool)}
        >
          Post an offer
        </Button>
      )}
    </div>
  );
}

/**
 * Staleness is a crop-year comparison when the view publishes the expiry
 * year, so a prior-year signal cannot look fresh after the calendar resets.
 */
function adviceStaleness(
  signal: {
    readonly expiresDay: number;
    readonly expiresYearIndex?: number;
    readonly signalExpiryDay?: number;
    readonly signalExpiryYearIndex?: number;
  },
  currentDay?: number,
  currentYearIndex?: number,
): { readonly stale: boolean; readonly daysStale: number } {
  if (currentDay === undefined) return { stale: false, daysStale: 0 };
  const expiryDay = signal.signalExpiryDay ?? signal.expiresDay;
  const expiryYear = signal.signalExpiryYearIndex ?? signal.expiresYearIndex;
  if (expiryYear !== undefined && currentYearIndex !== undefined) {
    const daysStale =
      (currentYearIndex - expiryYear) * 365 + currentDay - expiryDay;
    return { stale: daysStale > 0, daysStale: Math.max(0, daysStale) };
  }
  const daysStale = currentDay - expiryDay;
  return { stale: daysStale > 0, daysStale: Math.max(0, daysStale) };
}

export function MarketingSignals({
  marketing,
  buyerTerms,
  currentDay,
  currentYearIndex,
  settlementDetails,
  onOpenAction,
}: {
  marketing: MarketingView | undefined;
  buyerTerms: BuyerTermsView | undefined;
  currentDay?: number;
  currentYearIndex?: number;
  settlementDetails?: SettlementDetails;
  onOpenAction?: (id: string, prefill?: Record<string, unknown>) => void;
}) {
  if (
    marketing === undefined &&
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
          {marketing.adviceSignal === null
            ? null
            : (() => {
                const advice = marketing.adviceSignal;
                const staleness = adviceStaleness(
                  advice,
                  currentDay,
                  currentYearIndex,
                );
                return (
                  <div className="rounded border border-dashed p-1.5">
                    <div className={ROW}>
                      <span className="font-mono">{advice.sourceId}</span>
                      <Badge variant="outline">{advice.topic}</Badge>
                      <span className="ml-auto text-[10px] uppercase text-muted-foreground">
                        estimate
                      </span>
                    </div>
                    <p className="mt-0.5">
                      {advice.kind} signal{' '}
                      <span className="font-medium tabular-nums">
                        {advice.value}
                      </span>{' '}
                      ± {advice.errorBand}
                    </p>
                    <p className={staleness.stale ? 'text-warning' : MUTED}>
                      accuracy {Math.round(advice.accuracy * 100)}% · bias{' '}
                      {advice.bias} · issued day {advice.observedDay} · expires
                      day {advice.expiresDay}
                      {advice.expiresYearIndex === undefined
                        ? ''
                        : ` · year ${advice.expiresYearIndex}`}
                      {staleness.stale
                        ? ` · stale by ${staleness.daysStale} day${
                            staleness.daysStale === 1 ? '' : 's'
                          }`
                        : ''}
                    </p>
                    {staleness.stale && onOpenAction !== undefined ? (
                      <div className="mt-1 flex flex-wrap items-center gap-1">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onOpenAction('request-advice', {})}
                        >
                          Request fresh read
                        </Button>
                        <span className="text-[10px] text-warning">
                          Stale advice cannot be attached to a new sale until it
                          is refreshed.
                        </span>
                      </div>
                    ) : null}
                    {advice.conflictOfInterest ? (
                      <p className="text-warning">
                        Advisor may profit from this.
                      </p>
                    ) : null}
                    {advice.capBps === undefined ? null : (
                      <p className={MUTED}>
                        price cap{' '}
                        {Math.round((advice.capBps / 10000) * 100) / 100}%
                        {advice.standingEffect === undefined
                          ? ''
                          : ` · standing ${advice.standingEffect === 'none' ? 'unaffected' : advice.standingEffect}`}
                      </p>
                    )}
                  </div>
                );
              })()}
          {marketing.forecasts.slice(0, 4).map((forecast) => (
            <div key={forecast.id} className={ROW}>
              <span className="font-mono">{forecast.id}</span>
              <span>{forecast.topic}</span>
              <span className="tabular-nums">
                {forecast.forecastValue}
                {forecast.unit === undefined ? '' : ` ${forecast.unit}`} over{' '}
                {forecast.horizonDays}d
                {forecast.p10 === undefined || forecast.p90 === undefined
                  ? ''
                  : ` · p10–p90 ${forecast.p10}–${forecast.p90}`}
                {forecast.day === undefined
                  ? ''
                  : ` · filed day ${forecast.day}${
                      forecast.yearIndex === undefined
                        ? ''
                        : ` y${forecast.yearIndex}`
                    }`}
              </span>
              <span className={`ml-auto ${MUTED}`}>
                {forecast.resolved
                  ? forecast.error === null
                    ? 'resolved'
                    : `error ${forecast.error}`
                  : 'open'}
                {forecast.realizedValue === undefined
                  ? ''
                  : ` · realized ${forecast.realizedValue}`}
                {forecast.resolvedDay === undefined
                  ? ''
                  : ` · scored day ${forecast.resolvedDay}`}
              </span>
            </div>
          ))}
          <p className="text-[10px] text-muted-foreground">
            ± is the advisor&apos;s error band around its estimate; p10–p90 is
            the forecast interval, not the same band.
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

const SLICE_MAX_ROWS = 6;
const SLICE_MAX_FACTS = 12;
const SLICE_MAX_DEPTH = 3;
const SLICE_TITLE_KEYS = [
  'name',
  'label',
  'id',
  'lotId',
  'herdId',
  'machineId',
  'listingId',
  'parcelId',
  'productId',
  'assetId',
  'contractId',
  'counterpartyId',
] as const;
const SLICE_STATUS_KEYS = [
  'status',
  'state',
  'cullClass',
  'severity',
  'band',
] as const;

type SliceScalar = string | number | boolean;

function isSliceScalar(value: unknown): value is SliceScalar {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

function isSliceRecord(
  value: unknown,
): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sliceUnitSuffix(key: string, cash: boolean): string {
  const unit = /perhead/i.test(key)
    ? 'head'
    : /peracre/i.test(key)
      ? 'acre'
      : /perunit/i.test(key)
        ? 'unit'
        : /perbu|bu$/i.test(key)
          ? 'bu'
          : /perkg|kg$/i.test(key)
            ? 'kg'
            : /hours?$/i.test(key)
              ? 'h'
              : /days?$/i.test(key)
                ? 'd'
                : /acres?$/i.test(key)
                  ? 'ac'
                  : undefined;
  if (unit === undefined) return '';
  return cash ? `/${unit}` : ` ${unit}`;
}

function sliceScalarText(key: string, value: SliceScalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents/i.test(key)) return `${money(value)}${sliceUnitSuffix(key, true)}`;
  const rounded = Math.round(value * 100) / 100;
  if (/pct|percent/i.test(key)) return `${rounded}%`;
  if (/years?/i.test(key)) return `${rounded} y`;
  if (/hours?$/i.test(key)) return `${rounded} h`;
  if (/days?$/i.test(key)) return `${rounded} d`;
  return `${rounded}${sliceUnitSuffix(key, false)}`;
}

function sliceTitleKey(
  entry: Readonly<Record<string, unknown>>,
): string | undefined {
  return SLICE_TITLE_KEYS.find((key) => {
    const value = entry[key];
    return typeof value === 'string' && value.length > 0;
  });
}

function sliceStatus(
  entry: Readonly<Record<string, unknown>>,
): string | undefined {
  for (const key of SLICE_STATUS_KEYS) {
    const value = entry[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function sliceTitle(
  entry: Readonly<Record<string, unknown>>,
  index: number,
): string {
  const key = sliceTitleKey(entry);
  const value = key === undefined ? undefined : entry[key];
  return typeof value === 'string' ? value : `#${index + 1}`;
}

/** `appliedReports` / `credentials.api_key` as spaced player words. */
function sliceLabel(key: string): string {
  return titleCase(
    key
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/[._]/g, ' ')
      .trim(),
  );
}

function sliceVerb(tool: string): string {
  return toolLabel(tool);
}

function SliceFacts({
  record,
  skip,
}: {
  record: Readonly<Record<string, unknown>>;
  skip?: readonly string[];
}) {
  const entries = Object.entries(record).filter(
    ([key, value]) =>
      isSliceScalar(value) &&
      key !== 'enablingTool' &&
      skip?.includes(key) !== true,
  );
  if (entries.length === 0) return null;
  const shown = entries.slice(0, SLICE_MAX_FACTS);
  return (
    <>
      <dl className="grid grid-cols-2 gap-x-3 text-xs">
        {shown.map(([key, value]) => (
          <div key={key} className="contents">
            <dt className="truncate text-muted-foreground" title={key}>
              {sliceLabel(key)}
            </dt>
            <dd className="text-right tabular-nums">
              {isSliceScalar(value) ? sliceScalarText(key, value) : ''}
            </dd>
          </div>
        ))}
      </dl>
      {entries.length > shown.length ? (
        <p className="text-[10px] text-muted-foreground">
          {entries.length - shown.length} more fields not shown
        </p>
      ) : null}
    </>
  );
}

function SliceCard({
  entry,
  index,
  depth,
  onOpenTool,
}: {
  entry: Readonly<Record<string, unknown>>;
  index: number;
  depth: number;
  onOpenTool?: (tool: string) => void;
}) {
  const titleKey = sliceTitleKey(entry);
  const status = sliceStatus(entry);
  const statusKey = SLICE_STATUS_KEYS.find((key) => entry[key] === status);
  const tool =
    typeof entry['enablingTool'] === 'string'
      ? entry['enablingTool']
      : undefined;
  const nested = Object.entries(entry).filter(
    ([key, value]) =>
      key !== 'enablingTool' &&
      (Array.isArray(value) || isSliceRecord(value)) &&
      key !== statusKey,
  );
  return (
    <li className="rounded border border-border/50 p-1.5">
      <div className={ROW}>
        <span className="font-mono">{sliceTitle(entry, index)}</span>
        {status === undefined ? null : (
          <Badge variant="outline" className="font-normal">
            {status}
          </Badge>
        )}
        {tool === undefined || onOpenTool === undefined ? null : (
          <Button
            size="xs"
            className="ml-auto"
            onClick={() => onOpenTool(tool)}
          >
            {sliceVerb(tool)}
          </Button>
        )}
      </div>
      <SliceFacts
        record={entry}
        skip={[
          ...(titleKey === undefined ? [] : [titleKey]),
          ...(statusKey === undefined ? [] : [statusKey]),
        ]}
      />
      {depth >= SLICE_MAX_DEPTH
        ? null
        : nested.map(([key, value]) => (
            <div key={key} className="mt-1">
              <h5 className={HEADING}>{titleCase(key)}</h5>
              <SliceBody
                value={value}
                depth={depth + 1}
                onOpenTool={onOpenTool}
              />
            </div>
          ))}
    </li>
  );
}

function SliceBody({
  value,
  depth,
  onOpenTool,
}: {
  value: unknown;
  depth: number;
  onOpenTool?: (tool: string) => void;
}): ReactNode {
  if (value === undefined || value === null) {
    return <p className={`text-xs ${MUTED}`}>Not published.</p>;
  }
  if (Array.isArray(value)) {
    if (value.length === 0) {
      return <p className={`text-xs ${MUTED}`}>None published.</p>;
    }
    const shown = value.slice(0, SLICE_MAX_ROWS);
    return (
      <>
        <ul className="space-y-1">
          {shown.map((entry, index) =>
            isSliceRecord(entry) ? (
              <SliceCard
                key={index}
                entry={entry}
                index={index}
                depth={depth}
                onOpenTool={onOpenTool}
              />
            ) : (
              <li key={index} className="text-xs">
                {isSliceScalar(entry) ? sliceScalarText('', entry) : ''}
              </li>
            ),
          )}
        </ul>
        {value.length > shown.length ? (
          <p className="text-[10px] text-muted-foreground">
            {value.length - shown.length} more rows not shown
          </p>
        ) : null}
      </>
    );
  }
  if (isSliceRecord(value)) {
    const nested = Object.entries(value).filter(
      ([, entry]) => !isSliceScalar(entry),
    );
    return (
      <div className="space-y-1">
        <SliceFacts record={value} />
        {depth >= SLICE_MAX_DEPTH
          ? null
          : nested.map(([key, entry]) => (
              <div key={key}>
                <h5 className={HEADING}>{titleCase(key)}</h5>
                <SliceBody
                  value={entry}
                  depth={depth + 1}
                  onOpenTool={onOpenTool}
                />
              </div>
            ))}
      </div>
    );
  }
  return (
    <p className="text-xs">
      {isSliceScalar(value) ? sliceScalarText('', value) : ''}
    </p>
  );
}

/**
 * Renders a bounded engine-shaped slice as named cards with units, status
 * and one enabling verb per row. Arrays expand into cards instead of
 * collapsing to "N rows"; a capped list says how many rows are hidden.
 */
export function EngineSlice({
  title,
  value,
  onOpenTool,
}: {
  title: string;
  value: unknown;
  onOpenTool?: (tool: string) => void;
}) {
  if (value === undefined) return null;
  return (
    <div>
      <h4 className={HEADING}>{title}</h4>
      <SliceBody value={value} depth={0} onOpenTool={onOpenTool} />
    </div>
  );
}

const READOUT_MAX_ROWS = 40;
const READOUT_MAX_ARRAY = 6;

function readoutText(key: string, value: unknown): string | undefined {
  if (typeof value === 'string') return value;
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return undefined;
    if (/cents/i.test(key)) return money(value);
    if (/pct|percent/i.test(key)) return `${value}%`;
    if (/days/i.test(key)) return `${value} d`;
    return String(value);
  }
  return undefined;
}

function readoutFacts(
  value: unknown,
  prefix = '',
  depth = 0,
): [string, string][] {
  if (depth > 4) return [];
  if (Array.isArray(value)) {
    if (value.length === 0) return [[prefix || 'rows', 'none']];
    const facts: [string, string][] = [];
    for (const [index, entry] of value.slice(0, READOUT_MAX_ARRAY).entries()) {
      facts.push(...readoutFacts(entry, `${prefix}[${index}]`, depth + 1));
    }
    if (value.length > READOUT_MAX_ARRAY) {
      facts.push([
        `${prefix} more`,
        `${value.length - READOUT_MAX_ARRAY} rows not shown`,
      ]);
    }
    return facts;
  }
  if (typeof value !== 'object' || value === null) {
    const text = readoutText(prefix.split('.').pop() ?? prefix, value);
    return text === undefined ? [] : [[prefix || 'value', text]];
  }
  const facts: [string, string][] = [];
  for (const [key, entry] of Object.entries(value)) {
    const path = prefix === '' ? key : `${prefix}.${key}`;
    if (entry === null || entry === undefined) {
      facts.push([path, 'not published']);
      continue;
    }
    if (typeof entry === 'object') {
      facts.push(...readoutFacts(entry, path, depth + 1));
      continue;
    }
    const text = readoutText(key, entry);
    if (text !== undefined) facts.push([path, text]);
  }
  return facts;
}

/**
 * Typed readout for engine-shaped slices: labelled fact rows with unit strings,
 * array rows expanded up to a cap and an explicit not-published state instead
 * of "N rows".
 */
export function TypedReadout({
  title,
  value,
}: {
  title: string;
  value: unknown;
}) {
  if (value === undefined) return null;
  const facts = readoutFacts(value).slice(0, READOUT_MAX_ROWS);
  return (
    <div>
      <h4 className={HEADING}>{title}</h4>
      {facts.length === 0 ? (
        <p className={`text-xs ${MUTED}`}>Not published.</p>
      ) : (
        <dl className="grid grid-cols-2 gap-x-3 text-xs">
          {facts.map(([key, text], index) => (
            <div key={`${key}-${index}`} className="contents">
              <dt className="truncate text-muted-foreground" title={key}>
                {key.split('.').map(sliceLabel).join(' · ')}
              </dt>
              <dd className="text-right tabular-nums">{text}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export function PositionBook({
  positions,
  onOpenAction,
}: {
  positions: MarketPositionsView | undefined;
  onOpenAction?: (id: string, prefill?: Record<string, unknown>) => void;
}) {
  if (positions === undefined) return null;
  const { futures, options } = positions;
  if (futures.length === 0 && options.length === 0) {
    return (
      <div>
        <h3 className={HEADING}>Positions & options</h3>
        <p className={`text-xs ${MUTED}`}>
          No open futures or option positions. Without one, stored stock is
          fully exposed to the spot price; a futures or option position only
          appears here once you book one.
        </p>
      </div>
    );
  }
  const marginRisk = futures.filter((position) => position.marginCallRisk);
  return (
    <div className="space-y-2">
      <h3 className={HEADING}>Positions & options</h3>
      {marginRisk.length === 0 ? null : (
        <div
          role="alert"
          className="rounded border border-destructive/40 bg-destructive/10 px-2 py-1 text-xs text-destructive"
        >
          <p className="font-medium">Margin call risk</p>
          <ul className="mt-0.5 space-y-0.5">
            {marginRisk.map((position) => (
              <li key={position.id}>
                <span className="font-medium" title={position.id}>
                  {titleCase(position.cropId)}
                </span>{' '}
                · margin {money(position.marginCents)} · equity{' '}
                {money(
                  position.equityCents ??
                    position.marginCents + position.unrealizedCents,
                )}
                {position.maintenanceFloorCents === undefined
                  ? ''
                  : ` · floor ${money(position.maintenanceFloorCents)}`}
                {position.marginCallAmountCents === undefined ||
                position.marginCallAmountCents <= 0
                  ? ''
                  : ` · call ${money(position.marginCallAmountCents)}`}
                {position.marginCallDeadlineDay === undefined
                  ? ''
                  : ` · cure by ${
                      position.marginCallYearIndex === undefined
                        ? ''
                        : `year ${position.marginCallYearIndex} `
                    }day ${position.marginCallDeadlineDay}`}
                {position.marginCallDaysLeft === undefined
                  ? ''
                  : ` · ${position.marginCallDaysLeft} day${
                      position.marginCallDaysLeft === 1 ? '' : 's'
                    } left`}
                {position.liquidationPriceCents === undefined
                  ? ''
                  : ` · forced sale at ${money(position.liquidationPriceCents)}`}
                {position.worstCaseLossCents === undefined
                  ? ''
                  : ` · worst case loss ${money(position.worstCaseLossCents)}`}
                {' · add margin or reduce the position before liquidation.'}
                {onOpenAction === undefined ? null : (
                  <span className="mt-1 flex flex-wrap gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onOpenAction('deposit-margin', {
                          positionId: position.id,
                        })
                      }
                    >
                      Deposit margin
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() =>
                        onOpenAction('close-futures', {
                          positionId: position.id,
                        })
                      }
                    >
                      Close position
                    </Button>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {futures.length === 0 ? null : (
        <ul className="space-y-1 text-xs">
          {futures.map((position) => (
            <li
              key={position.id}
              className="rounded border p-1.5"
              title={`Position ${position.id}`}
            >
              <div className={ROW}>
                <span className="font-medium">
                  {titleCase(position.cropId)}
                </span>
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
                    state="estimate"
                  />
                </dd>
                <dt className={MUTED}>Margin</dt>
                <dd className="text-right tabular-nums">
                  {money(position.marginCents)}
                </dd>
                <dt className={MUTED}>Maintenance floor</dt>
                <dd className="text-right tabular-nums">
                  {position.maintenanceFloorCents === undefined
                    ? 'not published'
                    : money(position.maintenanceFloorCents)}
                </dd>
                <dt className={MUTED}>Expires</dt>
                <dd className="text-right tabular-nums">
                  year {position.expiryYearIndex} · day {position.expiryDay}
                </dd>
                {position.daysToExpiry === undefined ? null : (
                  <>
                    <dt className={MUTED}>Days to delivery</dt>
                    <dd className="text-right tabular-nums">
                      {position.daysToExpiry} d
                    </dd>
                  </>
                )}
                {position.nightlyCarryCents === undefined ? null : (
                  <>
                    <dt className={MUTED}>Carry / night</dt>
                    <dd className="text-right tabular-nums">
                      {money(position.nightlyCarryCents)}
                    </dd>
                  </>
                )}
                {position.worstCaseLossCents === undefined ? null : (
                  <>
                    <dt className={MUTED}>Worst case (floor exit)</dt>
                    <dd className="text-right tabular-nums">
                      {money(position.worstCaseLossCents)}
                    </dd>
                  </>
                )}
              </dl>
              <p className={`mt-0.5 text-[10px] ${MUTED}`}>
                {position.lastMarkDay === undefined
                  ? `The mark is the engine's last nightly settlement price, not a live quote; its exact as-of time is not published.`
                  : `Mark is the engine's last nightly settlement price, stamped year ${
                      position.lastMarkYearIndex ?? 0
                    } · day ${position.lastMarkDay}; it is not a live quote.`}
              </p>
              {onOpenAction === undefined ? null : (
                <span className="mt-1 flex flex-wrap gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      onOpenAction('close-futures', {
                        positionId: position.id,
                      })
                    }
                  >
                    Close
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      onOpenAction('roll-futures', {
                        positionId: position.id,
                      })
                    }
                  >
                    Roll
                  </Button>
                </span>
              )}
              <MetricGauge
                label="Margin cover · assets ÷ margin"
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
              {position.maintenanceFloorCents === undefined ||
              position.maintenanceFloorCents <= 0 ? null : (
                <MetricGauge
                  label="Equity ÷ maintenance floor"
                  value={Math.min(
                    100,
                    Math.round(
                      ((position.equityCents ??
                        position.marginCents + position.unrealizedCents) /
                        position.maintenanceFloorCents) *
                        100,
                    ),
                  )}
                  tone={position.marginCallRisk ? 'danger' : 'success'}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {options.length === 0 ? null : (
        <ul className="space-y-1 text-xs">
          {options.map((option) => (
            <li
              key={option.id}
              className="rounded border p-1.5"
              title={`Option ${option.id}`}
            >
              <div className={ROW}>
                <span className="font-medium">{titleCase(option.cropId)}</span>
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
                <span className={MUTED}>Premium total</span>
                <span className="tabular-nums">
                  {money(option.premiumCentsPerUnit * option.quantity)}
                </span>
                <span className={MUTED}>Break-even</span>
                <span className="tabular-nums">
                  <MoneyValue
                    cents={
                      option.breakEvenCentsPerUnit ??
                      (option.kind === 'call'
                        ? option.strikeCentsPerUnit + option.premiumCentsPerUnit
                        : option.strikeCentsPerUnit -
                          option.premiumCentsPerUnit)
                    }
                    state="estimate"
                  />
                </span>
                {option.maxLossCents === undefined ? null : (
                  <>
                    <span className={MUTED}>Most you can lose</span>
                    <span className="tabular-nums">
                      <MoneyValue
                        cents={option.maxLossCents}
                        state="estimate"
                      />
                    </span>
                  </>
                )}
                {option.underlyingPriceCents === undefined ? null : (
                  <>
                    <span className={MUTED}>Underlying</span>
                    <span className="tabular-nums">
                      {money(option.underlyingPriceCents)}
                    </span>
                  </>
                )}
                {option.intrinsicValueCents === undefined ? null : (
                  <>
                    <span className={MUTED}>Intrinsic value</span>
                    <span className="tabular-nums">
                      <MoneyValue
                        cents={option.intrinsicValueCents}
                        state="estimate"
                      />
                    </span>
                  </>
                )}
                {option.timeValueCents === undefined ? null : (
                  <>
                    <span className={MUTED}>Time value</span>
                    <span className="tabular-nums">
                      {money(option.timeValueCents)}
                    </span>
                  </>
                )}
                {option.pnlCents === undefined ? null : (
                  <>
                    <span className={MUTED}>Profit / loss</span>
                    <span className="tabular-nums">
                      <MoneyValue cents={option.pnlCents} state="estimate" />
                    </span>
                  </>
                )}
                {option.marginFloorCents === undefined ? null : (
                  <>
                    <span className={MUTED}>Margin floor</span>
                    <span className="tabular-nums">
                      {money(option.marginFloorCents)}
                    </span>
                  </>
                )}
                <span className={MUTED}>Mark</span>
                <span className="tabular-nums">
                  {option.markValueCents === null
                    ? 'unmarked'
                    : money(option.markValueCents)}
                </span>
                <span className={MUTED}>Expires</span>
                <span className="tabular-nums">
                  {option.expiresDay === undefined
                    ? 'not published'
                    : `day ${option.expiresDay}${
                        option.expiresYearIndex === undefined
                          ? ''
                          : ` · year ${option.expiresYearIndex}`
                      }${
                        option.daysToExpiry === undefined
                          ? ''
                          : ` · ${option.daysToExpiry} d left`
                      }`}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      {positions.futuresTotal !== undefined ||
      positions.optionsTotal !== undefined ? (
        <p className={`text-[10px] ${MUTED}`}>
          Showing {futures.length}
          {positions.futuresTotal === undefined
            ? ''
            : ` of ${positions.futuresTotal}`}{' '}
          futures and {options.length}
          {positions.optionsTotal === undefined
            ? ''
            : ` of ${positions.optionsTotal}`}{' '}
          options.
        </p>
      ) : null}
    </div>
  );
}

export interface MarketEventRow {
  readonly id: string;
  readonly eventId: string;
  readonly name: string;
  readonly severity: 'low' | 'medium' | 'high';
  /** Engine event magnitude behind the shock, when the projection publishes it. */
  readonly magnitude?: number;
  /** Unshocked close per crop so the board can compare the list price. */
  readonly preSpikeCloseCents?: Readonly<Record<string, number>>;
  readonly startDay?: number;
  readonly expiresDay?: number;
  readonly phasesRemaining?: number;
  readonly affectedSystems: readonly string[];
}

/**
 * Listed option series with the terms `open_option` actually prices: strike
 * band, catalog premium floor, short margin and expiry. Long worst case is the
 * premium; a short option risks the posted margin.
 */
export function OptionChainBoard({
  contracts,
  spotByCrop,
  positions,
  onOpenAction,
}: {
  contracts: readonly OptionContractOfferView[] | undefined;
  spotByCrop?: ReadonlyMap<string, number>;
  positions?: MarketPositionsView;
  onOpenAction?: (id: string, prefill?: Record<string, unknown>) => void;
}) {
  if (contracts === undefined || contracts.length === 0) return null;
  const openByCrop = new Map<string, number>();
  for (const option of positions?.options ?? []) {
    openByCrop.set(option.cropId, (openByCrop.get(option.cropId) ?? 0) + 1);
  }
  return (
    <div className="space-y-1">
      <h3 className={HEADING}>Option chain</h3>
      <table className="w-full text-xs">
        <thead>
          <tr className={`text-left ${MUTED}`}>
            <th scope="col">Contract</th>
            <th scope="col">Type</th>
            <th scope="col" className="text-right">
              Strikes
            </th>
            <th scope="col" className="text-right">
              Expiry
            </th>
            <th scope="col" className="text-right">
              Premium from
            </th>
            <th scope="col" className="text-right">
              Short margin
            </th>
            <th scope="col" className="text-right">
              Long worst case
            </th>
            <th scope="col" />
          </tr>
        </thead>
        <tbody className="tabular-nums">
          {contracts.map((contract) => {
            const spot = spotByCrop?.get(contract.underlyingCropId);
            const premiumPerUnit = Math.round(
              (contract.minStrikeCents * contract.premiumPct) / 100,
            );
            const worstCaseCents = premiumPerUnit * contract.contractSize;
            const marginCents =
              Math.round(
                (contract.minStrikeCents *
                  contract.contractSize *
                  contract.marginPct) /
                  100,
              ) || 0;
            const openCount = openByCrop.get(contract.underlyingCropId) ?? 0;
            return (
              <tr key={contract.id} className={TABLE_ROW}>
                <td className="pr-2" title={contract.id}>
                  {contract.name}
                </td>
                <td>{contract.kind}</td>
                <td className="text-right">
                  {money(contract.minStrikeCents)}–
                  {money(contract.maxStrikeCents)}
                  <span className={MUTED}> /{contract.unit}</span>
                </td>
                <td className="text-right">
                  {contract.expiryMonth}/{contract.expiryDay}
                </td>
                <td className="text-right">
                  {contract.premiumPct}%
                  {spot === undefined ? null : (
                    <span className={MUTED}> · spot {money(spot)}</span>
                  )}
                </td>
                <td className="text-right">
                  {contract.marginPct}%
                  <span className={MUTED}> · {money(marginCents)}</span>
                </td>
                <td className="text-right">
                  {money(worstCaseCents)}
                  <span className={MUTED}>
                    {' '}
                    /{contract.contractSize} {contract.unit}
                  </span>
                </td>
                <td className="text-right">
                  {openCount === 0 ? null : (
                    <span className={`mr-1 ${MUTED}`}>{openCount} open</span>
                  )}
                  {onOpenAction === undefined ? null : (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        onOpenAction('open-option', {
                          contractId: contract.id,
                          side: 'long',
                          quantity: 1,
                          strikeCentsPerUnit: contract.minStrikeCents,
                        })
                      }
                    >
                      Open
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className={`text-[10px] ${MUTED}`}>
        Strikes are quoted in the contract unit; long worst case is the catalog
        premium floor at the lowest listed strike, and a short option posts the
        margin above.
      </p>
    </div>
  );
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
        {spikeMultiplier === undefined || spikeMultiplier <= 1 ? null : (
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
              {event.magnitude === undefined ? null : (
                <span className={`tabular-nums ${MUTED}`}>
                  magnitude {event.magnitude}
                </span>
              )}
              {event.preSpikeCloseCents === undefined ? null : (
                <span className={MUTED}>
                  list{' '}
                  {Object.entries(event.preSpikeCloseCents)
                    .slice(0, 4)
                    .map(([crop, cents]) => `${crop} ${money(cents)}`)
                    .join(' · ')}{' '}
                  · reverts to list when the shock expires
                </span>
              )}
              {event.startDay === undefined ? null : (
                <span className={MUTED}>started day {event.startDay}</span>
              )}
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

/** Tiny forward shape drawn from the published quotes; nothing is interpolated. */
function CurveShape({ points }: { points: FuturesCurveRow['points'] }) {
  const sorted = [...points].sort(
    (left, right) => left.daysAhead - right.daysAhead,
  );
  if (sorted.length < 2) {
    return <span className="text-muted-foreground">Not enough quotes</span>;
  }
  const quotes = sorted.map((point) => point.quoteCents);
  const min = Math.min(...quotes);
  const max = Math.max(...quotes);
  const first = quotes[0] ?? 0;
  const last = quotes[quotes.length - 1] ?? 0;
  const shapeWord =
    last > first ? 'contango' : last < first ? 'backwardation' : 'flat';
  const span = max === min ? 1 : max - min;
  const coordinates = sorted
    .map((point, index) => {
      const x = (index / (sorted.length - 1)) * 80;
      const y = 18 - ((point.quoteCents - min) / span) * 16;
      return `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`;
    })
    .join(' ');
  return (
    <span className="inline-flex items-center gap-1">
      <svg
        width={80}
        height={20}
        role="img"
        aria-label={`Forward shape, ${money(min)} to ${money(max)}`}
        className="inline-block"
      >
        <polyline
          points={coordinates}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
        />
      </svg>
      <span className="text-[10px] text-muted-foreground">{shapeWord}</span>
    </span>
  );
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
            <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
              Forward marks per delivery day; the small line under each quote is
              the change versus spot.
            </caption>
            <thead>
              <tr className={`text-left ${MUTED}`}>
                <th scope="col">Crop</th>
                <th scope="col" className="text-right">
                  Spot
                </th>
                <th scope="col">Shape</th>
                {[
                  ...new Set(
                    curves.flatMap((curve) =>
                      curve.points.map((point) => point.daysAhead),
                    ),
                  ),
                ]
                  .sort((left, right) => left - right)
                  .map((days) => {
                    const deliveryDay = curves
                      .flatMap((curve) => curve.points)
                      .find((point) => point.daysAhead === days)?.deliveryDay;
                    return (
                      <th key={days} scope="col" className="text-right">
                        +{days}d
                        {deliveryDay === undefined ? null : (
                          <span className="block text-[10px] font-normal text-muted-foreground">
                            day {deliveryDay}
                          </span>
                        )}
                      </th>
                    );
                  })}
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {curves.map((curve) => (
                <tr key={curve.cropId} className="border-t">
                  <td>{titleCase(curve.cropId)}</td>
                  <td className="text-right">{money(curve.spotCents)}</td>
                  <td>
                    <CurveShape points={curve.points} />
                  </td>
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
                          {point === undefined ? (
                            '–'
                          ) : (
                            <>
                              {money(point.quoteCents)}
                              <span className="block text-[10px] text-muted-foreground">
                                {point.quoteCents - curve.spotCents >= 0
                                  ? '+'
                                  : '-'}
                                {money(
                                  Math.abs(point.quoteCents - curve.spotCents),
                                )}
                              </span>
                            </>
                          )}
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
