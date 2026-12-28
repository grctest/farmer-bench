import { isDefined } from 'remeda';
import type { TurnContext } from '@/api/types.ts';
import { NotPublished } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  flowerCullActionPrefill,
  flowerCullActions,
  flowerCullRows,
  flowerDisposalRecords,
} from '@/game/flower-cull-tray';
import { flowerSaleGate } from '@/game/flower-plan';
import {
  compareStrip,
  FLORIST_GRADE_LADDER,
  gradeLadder,
} from '@/game/processing-plan';
import { toolLabel } from '@/game/tool-labels';
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import { SaleGateBanner } from './sale-gate-banner';

// @lat: [[web-client#Web client#Components#Florist bench]]
const MUTED = 'text-muted-foreground';
const LABEL =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

const GRADE_ORDER = ['florist_a', 'florist_b', 'florist_c', 'cull'] as const;

const GRADE_WORD: Readonly<Record<string, string>> = {
  florist_a: 'A',
  florist_b: 'B',
  florist_c: 'C',
  cull: 'cull',
};

const GRADE_BAR: Readonly<Record<string, string>> = {
  florist_a: 'bg-success',
  florist_b: 'bg-chart-3',
  florist_c: 'bg-warning',
  cull: 'bg-destructive',
};

/**
 * Plain-language meaning of each ladder rung. These describe the grade's
 * market position, not a numeric cut-off the engine has not published.
 */
const GRADE_MEANING: Readonly<Record<string, string>> = {
  florist_a: 'premium stems, longest vase life and cleanest heads',
  florist_b: 'sound stems, shorter vase life or a minor blemish',
  florist_c: 'saleable but short-lived - design or local use, not premium',
  cull: 'too damaged or old for a fresh bunch - cull channel only',
};

const gradeWord = (grade: string | null | undefined): string =>
  grade === null || grade === undefined
    ? 'ungraded'
    : (GRADE_WORD[grade] ?? grade);

const gradeMeaning = (grade: string | null | undefined): string | undefined =>
  grade === null || grade === undefined ? undefined : GRADE_MEANING[grade];

const productWord = (productId: string): string => titleCase(productId);

/**
 * Florist bench built from the flower facts the turn context actually
 * publishes: graded storage lots, the flower-enterprise budget and the
 * canonical grade ladder with its haircuts. The cooler decay rate, per-grade
 * settled prices and recipe margins are named as not published instead of
 * being reconstructed.
 */
export function FloristBench({
  context,
  actions = [],
  onOpenAction,
}: {
  context: TurnContext;
  actions?: readonly GameActionView[];
  onOpenAction?: (id: string, prefill?: Record<string, unknown>) => void;
}) {
  const enterprise = context.desks?.flowerEnterprise;
  const storageAlerts = context.desks?.storage?.alerts ?? [];
  const storageLots = context.desks?.storage?.lots ?? [];
  const FLOWER_PRODUCT =
    /flower|rose|tulip|dahlia|peony|sunflower|bouquet|stem|bunch/i;
  // A cull lot may carry only the generic grade; keep it when its product or
  // unit still reads as a flower, so the cull tray can see it.
  const lots = storageLots.filter(
    (lot) =>
      lot.flowerGrade !== undefined ||
      lot.flowerUnit !== undefined ||
      (lot.grade === 'cull' &&
        FLOWER_PRODUCT.test(`${lot.productId} ${lot.unit}`)),
  );
  const structures = context.desks?.storage?.structures ?? [];
  const coolerReadout = context.desks?.flowerCooler?.[0];
  const coolerStructure = structures.find((structure) =>
    /cooler/i.test(`${structure.id} ${structure.name}`),
  );
  // The flower-enterprise slice is always present, so an empty budget must not
  // put a florist bench on every processing desk. Show it only for a grower
  // with flower crop rows, flower lots or other flower evidence (a cooler, a
  // flower domain or a flower action).
  const activeEnterprise =
    enterprise !== undefined && enterprise.byCrop.length > 0;
  const flowerEvidence =
    coolerStructure !== undefined ||
    (context.domains ?? []).some((domain) => /flower|florist/i.test(domain)) ||
    actions.some((action) =>
      /flower|florist|bouquet|cooler/i.test(
        `${action.toolName} ${action.label} ${action.description}`,
      ),
    );
  if (lots.length === 0 && !activeEnterprise && !flowerEvidence) return null;
  if (lots.length === 0 && !activeEnterprise) {
    // The desk was opened by a flower domain/cooler/action but holds no lots
    // yet: say so instead of returning nothing.
    return (
      <section
        aria-label="Florist bench"
        className="space-y-1 rounded border border-dashed p-2 text-xs"
      >
        <h3 className="font-medium">Florist bench</h3>
        <p className={MUTED}>
          No flower lots yet. Plant a flower crop, hire a flower cutter or open
          a flower enterprise to start cutting bunches.
        </p>
      </section>
    );
  }
  const priceByProduct = new Map(
    context.marketPrices.map((price) => [price.productId, price]),
  );
  const mix = GRADE_ORDER.map((grade) => ({
    grade,
    word: gradeWord(grade),
    count: lots.filter((lot) => lot.flowerGrade === grade).length,
  })).filter((row) => row.count > 0);
  const mixTotal = mix.reduce((total, row) => total + row.count, 0);
  const wilting = lots.filter(
    (lot) =>
      lot.vaseLifeDaysRemaining !== undefined &&
      lot.vaseLifeDaysRemaining !== null &&
      lot.vaseLifeDaysRemaining <= 2,
  );
  // Cooler readings the storage slice already publishes per held lot.
  const coolerTemps = lots.map((lot) => lot.holdingTempC).filter(isDefined);
  const holdingDays = lots
    .map((lot) => lot.elapsedHoldingDays)
    .filter(isDefined);
  const coolerTemperatures =
    coolerTemps.length === 0
      ? undefined
      : {
          minC: Math.min(...coolerTemps),
          maxC: Math.max(...coolerTemps),
          rh: lots.map((lot) => lot.holdingRhPct).filter(isDefined),
        };
  const minVaseLife = lots.reduce<number | undefined>((min, lot) => {
    const days = lot.vaseLifeDaysRemaining;
    if (days === undefined || days === null) return min;
    return min === undefined ? days : Math.min(min, days);
  }, undefined);
  const coolerRecords = context.records.filter(
    (record) =>
      /structure|cooler/i.test(record.kind) &&
      /cooler/i.test(`${record.id} ${record.label ?? ''}`),
  );
  const coolerAlert = storageAlerts.some((alert) =>
    /cooler/i.test(`${alert.id} ${alert.message ?? ''}`),
  );
  const hasCooler =
    coolerTemperatures !== undefined ||
    coolerRecords.length > 0 ||
    coolerAlert ||
    coolerStructure !== undefined;
  // A dairy bulk-tank service also mentions "cooler"; never bind it here.
  const coolerAction = actions.find(
    (action) =>
      /cooler/i.test(
        `${action.toolName} ${action.label} ${action.description}`,
      ) &&
      !/bulk.?tank|dairy|milk/i.test(
        `${action.toolName} ${action.label} ${action.description}`,
      ),
  );
  const sellAction = actions.find(
    (action) => /sell/i.test(action.toolName) && action.available,
  );
  const stampAction = actions.find(
    (action) =>
      /stamp|grade/i.test(`${action.toolName} ${action.label}`) &&
      action.available,
  );
  const shelfByGrade = GRADE_ORDER.flatMap((grade) => {
    const remaining = lots
      .filter((lot) => lot.flowerGrade === grade)
      .map((lot) => lot.vaseLifeDaysRemaining)
      .filter((days): days is number => days !== undefined && days !== null);
    if (remaining.length === 0) return [];
    return [
      { grade, word: gradeWord(grade), daysLeft: Math.min(...remaining) },
    ];
  });
  const cullRows = flowerCullRows(
    lots,
    context.marketPrices,
    flowerDisposalRecords(context.desks?.ledger?.postings ?? []),
  );
  const cullActions = flowerCullActions(actions);
  const lotById = new Map(lots.map((lot) => [lot.lotId, lot] as const));
  // The helper sorts by lot id, which is not a displayed field; sort by the
  // product and bunch count the tray actually shows.
  const cullRowsSorted = [...cullRows].sort(
    (left, right) =>
      productWord(left.productId).localeCompare(productWord(right.productId)) ||
      right.bunches - left.bunches,
  );
  const disposalCostMissing = cullRows.some(
    (row) => row.disposalCostCents === undefined,
  );
  return (
    <section
      aria-label="Florist bench"
      className="space-y-2 rounded border p-2 text-xs"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className="font-medium">Florist bench</h3>
        <span className={MUTED}>cut flowers - not seed oil</span>
        <span className={`basis-full text-[11px] ${MUTED}`}>
          Only fresh bunches are accepted at the fresh florist outlet; culls go
          to the cull tray.
        </span>
        {enterprise === undefined ? null : (
          <>
            <Badge variant="secondary">
              {enterprise.byCrop.reduce(
                (total, row) => total + row.bunchesOnHand,
                0,
              )}{' '}
              bunches on hand
            </Badge>
            <Badge variant="outline">cull {enterprise.cullSharePct}%</Badge>
            <span className={`ml-auto tabular-nums ${MUTED}`}>
              margin {money(enterprise.marginCents)}
            </span>
          </>
        )}
      </div>
      {lots.length === 0 && !activeEnterprise ? (
        <p className="rounded border border-dashed p-2 text-[11px] text-muted-foreground">
          No flower lots yet. The chain is: plant a flower crop, keep hives near
          it for pollination, cut and cool the stems, then grade and sell them
          here. A lot appears once a harvest stamps a flower grade or unit.
        </p>
      ) : null}
      {mixTotal > 0 ? (
        <div className="space-y-0.5">
          <h4 className={LABEL}>Grade mix</h4>
          <div className="flex h-1.5 w-full overflow-hidden rounded">
            {mix.map((row) => (
              <span
                key={row.grade}
                className={GRADE_BAR[row.grade] ?? 'bg-muted-foreground'}
                style={{ width: `${(row.count / mixTotal) * 100}%` }}
              />
            ))}
          </div>
          <p className={MUTED}>
            {mix.map((row) => `${row.word} ${row.count}`).join(' · ')}
          </p>
        </div>
      ) : null}
      {enterprise === undefined ? null : (
        <div className="space-y-0.5">
          <h4 className={LABEL}>Budget · this year</h4>
          <p className="tabular-nums">
            revenue {money(enterprise.revenueCents)} · cost{' '}
            {money(enterprise.costCents)} · margin{' '}
            {money(enterprise.marginCents)}
          </p>
          {enterprise.costPerCutCents === undefined ? null : (
            <p className={`tabular-nums ${MUTED}`}>
              cost per cut {money(enterprise.costPerCutCents)}
            </p>
          )}
          <p className={`tabular-nums ${MUTED}`}>
            labour {money(enterprise.labourCents)} · cooler{' '}
            {money(enterprise.coolerCents)} · packing{' '}
            {money(enterprise.packingCents)} · cull loss{' '}
            {money(enterprise.cullLossCents)}
          </p>
          <p className={`tabular-nums ${MUTED}`}>
            settled {enterprise.settledBunches} of {enterprise.demandCapBunches}{' '}
            bunch cap · {enterprise.headroomBunches} headroom
          </p>
          <ul className="space-y-0.5 tabular-nums">
            {[
              {
                label: 'Revenue',
                cents: enterprise.revenueCents,
                sign: '',
              },
              {
                label: 'Labour',
                cents: enterprise.labourCents,
                sign: '−',
              },
              {
                label: 'Cooler',
                cents: enterprise.coolerCents,
                sign: '−',
              },
              {
                label: 'Packing',
                cents: enterprise.packingCents,
                sign: '−',
              },
              {
                label: 'Cull loss',
                cents: enterprise.cullLossCents,
                sign: '−',
              },
            ].map((line) => (
              <li key={line.label} className="flex flex-wrap gap-2">
                <span className="w-20 text-muted-foreground">{line.label}</span>
                <span>
                  {line.sign}
                  {money(line.cents)}
                </span>
                <span className={MUTED}>
                  {enterprise.revenueCents > 0
                    ? `${Math.round((line.cents / enterprise.revenueCents) * 100)}% of revenue`
                    : 'share not published (no revenue yet)'}
                </span>
              </li>
            ))}
            <li className="flex flex-wrap gap-2 border-t border-border/50 font-medium">
              <span className="w-20">Margin</span>
              <span>{money(enterprise.marginCents)}</span>
              <span className={MUTED}>
                {enterprise.revenueCents > 0
                  ? `${Math.round((enterprise.marginCents / enterprise.revenueCents) * 100)}% of revenue`
                  : 'share not published (no revenue yet)'}
              </span>
            </li>
          </ul>
          <p className={`text-[11px] ${MUTED}`}>
            Why: each line is the enterprise budget&apos;s own cost stack. A C
            grade earns less at the same cost, so its margin shrinks first.
          </p>
          {enterprise.byCrop.map((row) => (
            <p
              key={`${row.cropId}-${row.yearIndex}`}
              className={`tabular-nums ${MUTED}`}
            >
              {productWord(row.cropId)}: {row.cutCount} cuts ·{' '}
              {row.costPerCutCents === undefined
                ? ''
                : `cost/cut ${money(row.costPerCutCents)} · `}
              {row.bunchesOnHand} on hand · cull {row.cullSharePct}% · cap{' '}
              {row.demandCapBunches} · headroom {row.headroomBunches}
              {row.costStack.length === 0
                ? ''
                : ` · ${row.costStack
                    .map((line) => `${line.line} ${money(line.amountCents)}`)
                    .join(', ')}`}
            </p>
          ))}
          {enterprise.enablingTools === undefined ? null : (
            <p className={`text-[11px] ${MUTED}`}>
              Next:{' '}
              {enterprise.enablingTools
                .map((tool) => toolLabel(tool))
                .join(' · ')}
            </p>
          )}
        </div>
      )}
      {lots.length === 0 ? null : (
        <ul className="space-y-1">
          {lots.map((lot) => {
            const price = priceByProduct.get(lot.productId);
            const details = [
              lot.stemLengthCm === undefined || lot.stemLengthCm === null
                ? undefined
                : `stems ${lot.stemLengthCm} cm`,
              lot.bloomCount === undefined || lot.bloomCount === null
                ? undefined
                : `${lot.bloomCount} blooms`,
              lot.turgorPct === undefined || lot.turgorPct === null
                ? undefined
                : `turgor ${lot.turgorPct}%`,
              lot.damagePct === undefined || lot.damagePct === null
                ? undefined
                : `damage ${lot.damagePct}%`,
            ].filter(isDefined);
            return (
              <li key={lot.lotId} className="rounded border p-1.5">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-medium" title={lot.lotId}>
                    {productWord(lot.productId)}
                  </span>
                  <Badge variant="outline">{gradeWord(lot.flowerGrade)}</Badge>
                  {lot.zoneId === undefined ? null : (
                    <span className={MUTED}>
                      Zone {lot.zoneId}
                      {lot.cutNumber === undefined
                        ? ''
                        : ` · cut ${lot.cutNumber}`}
                    </span>
                  )}
                  <span className="tabular-nums">
                    {lot.quantity} {lot.unit}
                  </span>
                  {lot.vaseLifeDaysRemaining === undefined ||
                  lot.vaseLifeDaysRemaining === null ? (
                    lot.flowerGrade === undefined ||
                    lot.flowerGrade === null ? null : (
                      <span className={`tabular-nums ${MUTED}`}>
                        vase life not published
                      </span>
                    )
                  ) : (
                    <span
                      className={`tabular-nums ${
                        lot.vaseLifeDaysRemaining <= 2
                          ? 'text-destructive'
                          : lot.vaseLifeDaysRemaining <= 5
                            ? 'text-warning'
                            : ''
                      }`}
                    >
                      vase {lot.vaseLifeDaysRemaining}
                      {lot.initialVaseLifeDays === undefined ||
                      lot.initialVaseLifeDays === null
                        ? ' d left'
                        : ` of ${lot.initialVaseLifeDays} d left`}
                    </span>
                  )}
                  {lot.flowerWarmHold === true ? (
                    <Badge variant="destructive">warm-held</Badge>
                  ) : null}
                  {lot.spoilageFactor === undefined ? null : (
                    <Badge
                      variant={
                        lot.spoilageFactor > 1 ? 'destructive' : 'outline'
                      }
                    >
                      spoilage ×{lot.spoilageFactor}
                    </Badge>
                  )}
                  {lot.flowerDecayPerDay === undefined ? null : (
                    <span className={`tabular-nums ${MUTED}`}>
                      decay {lot.flowerDecayPerDay}/day
                    </span>
                  )}
                  {lot.holdingTempC === undefined ? null : (
                    <span className={`tabular-nums ${MUTED}`}>
                      {lot.holdingTempC} °C
                      {lot.holdingRhPct === undefined
                        ? ''
                        : ` · ${lot.holdingRhPct}% RH`}
                    </span>
                  )}
                  <span className={`ml-auto tabular-nums ${MUTED}`}>
                    {price === undefined
                      ? 'market price not published'
                      : `${money(price.priceCents)}/${price.unit ?? lot.unit} market quote - not grade-adjusted`}
                  </span>
                </div>
                <p className={`text-[11px] ${MUTED}`}>
                  {gradeWord(lot.flowerGrade)}
                  {gradeMeaning(lot.flowerGrade) === undefined
                    ? ''
                    : ` (${gradeMeaning(lot.flowerGrade)})`}
                  {details.length === 0 ? '' : ` - ${details.join(', ')}`}
                  {lot.stemLengthCm === undefined &&
                  lot.bloomCount === undefined
                    ? ' - stems and blooms are not published in this slice.'
                    : ''}
                </p>
                <p className="text-[11px]">
                  {gradeLadder(
                    lot.flowerGrade,
                    FLORIST_GRADE_LADDER,
                    lot.preProcessingGrade,
                  ).rungs.map(
                    (rung, index) => (
                      <span
                        key={rung.label}
                        className={
                          rung.state === 'current' ? 'font-semibold' : MUTED
                        }
                      >
                        {index === 0 ? '' : ' - '}
                        {rung.state === 'current'
                          ? `[${gradeWord(rung.label)}]`
                          : gradeWord(rung.label)}
                      </span>
                    ),
                  )}
                </p>
                <details className="mt-1">
                  <summary className="cursor-pointer text-[11px] text-muted-foreground">
                    Why this grade · {gradeWord(lot.flowerGrade)}
                  </summary>
                  <table className="mt-1 w-full text-[11px] tabular-nums">
                    <tbody>
                      {[
                        {
                          label: 'Stem length',
                          value:
                            lot.stemLengthCm === undefined ||
                            lot.stemLengthCm === null
                              ? undefined
                              : `${lot.stemLengthCm} cm`,
                        },
                        {
                          label: 'Blooms',
                          value:
                            lot.bloomCount === undefined ||
                            lot.bloomCount === null
                              ? undefined
                              : String(lot.bloomCount),
                        },
                        {
                          label: 'Turgor',
                          value:
                            lot.turgorPct === undefined ||
                            lot.turgorPct === null
                              ? undefined
                              : `${lot.turgorPct}%`,
                        },
                        {
                          label: 'Damage',
                          value:
                            lot.damagePct === undefined ||
                            lot.damagePct === null
                              ? undefined
                              : `${lot.damagePct}%`,
                        },
                        {
                          label: 'Vase life',
                          value:
                            lot.vaseLifeDaysRemaining === undefined ||
                            lot.vaseLifeDaysRemaining === null
                              ? undefined
                              : lot.initialVaseLifeDays === undefined ||
                                  lot.initialVaseLifeDays === null
                                ? `${lot.vaseLifeDaysRemaining} day(s) left (initial not published)`
                                : `${lot.vaseLifeDaysRemaining} of ${lot.initialVaseLifeDays} day(s)`,
                        },
                        {
                          label: 'Decay rate',
                          value:
                            lot.flowerDecayPerDay === undefined
                              ? undefined
                              : `${lot.flowerDecayPerDay} vase-day(s)/day${
                                  lot.flowerTemperaturePenalty === undefined &&
                                  lot.flowerHumidityPenalty === undefined
                                    ? ''
                                    : ` (heat +${lot.flowerTemperaturePenalty ?? 0}, humidity +${lot.flowerHumidityPenalty ?? 0})`
                                }`,
                        },
                        {
                          label: 'Holding',
                          value:
                            lot.flowerWarmHold === undefined
                              ? undefined
                              : lot.flowerWarmHold
                                ? 'held without serviceable cooling (ambient)'
                                : 'serviceable cooler',
                        },
                        {
                          label: 'Next night',
                          value:
                            lot.flowerNextGrade === undefined
                              ? undefined
                              : `${gradeWord(lot.flowerNextGrade)}${
                                  lot.flowerNextGradeReason === undefined
                                    ? ''
                                    : ` - ${lot.flowerNextGradeReason}`
                                }`,
                        },
                      ].map((metric) => (
                        <tr key={metric.label}>
                          <th
                            scope="row"
                            className="py-0.5 text-left font-normal text-muted-foreground"
                          >
                            {metric.label}
                          </th>
                          <td className="py-0.5 text-right">
                            {metric.value ?? 'not published'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {lot.flowerVaseLifeCurve === undefined ||
                  lot.flowerVaseLifeCurve.length === 0 ? null : (
                    <p className={`mt-1 text-[11px] tabular-nums ${MUTED}`}>
                      Vase-life curve:{' '}
                      {lot.flowerVaseLifeCurve
                        .map(
                          (point) =>
                            `${point.inDays}d ${gradeWord(point.grade)} (${point.remainingVaseLifeDays} d)`,
                        )
                        .join(' · ')}
                    </p>
                  )}
                  <p className={`mt-0.5 text-[10px] ${MUTED}`}>
                    The engine&apos;s exact grade cut-offs are not published;
                    the ladder above is the rung order and each rung&apos;s
                    haircut. Grade {gradeWord(lot.flowerGrade)} means{' '}
                    {gradeMeaning(lot.flowerGrade) ?? 'no published meaning'}.
                  </p>
                  {stampAction === undefined ? (
                    <p className={`text-[10px] ${MUTED}`}>
                      No grade-stamp action is open for this lot.
                    </p>
                  ) : (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-1"
                      title={stampAction.description}
                      onClick={() => onOpenAction?.(stampAction.id)}
                    >
                      {stampAction.label}
                    </Button>
                  )}
                </details>
                <details className="mt-1">
                  <summary className="cursor-pointer text-[11px] text-muted-foreground">
                    Sale gate · {gradeWord(lot.flowerGrade)} bunch
                  </summary>
                  <SaleGateBanner
                    gate={flowerSaleGate(lot, storageAlerts)}
                    actions={actions}
                    onOpenAction={onOpenAction}
                  />
                  {lot.flowerGrade === 'cull' ? (
                    <p className="mt-1 text-[11px] text-warning">
                      A cull bunch is refused at the premium florist outlet and
                      routed to the cull channel or disposal - the warning above
                      is a refusal, not a discount.
                    </p>
                  ) : null}
                </details>
              </li>
            );
          })}
        </ul>
      )}
      {cullRows.length === 0 ? null : (
        <div className="rounded border p-1.5">
          <h4 className={LABEL}>Cull tray</h4>
          <p className={`text-[11px] ${MUTED}`}>
            Cull - too damaged or old to sell as a fresh bunch.
          </p>
          <ul className="space-y-1">
            {cullRowsSorted.map((row) => {
              const sourceLot = lotById.get(row.lotId);
              return (
                <li key={row.lotId} className="rounded border p-1.5">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span title={row.lotId}>{productWord(row.productId)}</span>
                    <Badge variant="destructive">cull</Badge>
                    {sourceLot?.vaseLifeDaysRemaining === undefined ||
                    sourceLot?.vaseLifeDaysRemaining === null ? null : (
                      <Badge variant="secondary">
                        vase life {sourceLot.vaseLifeDaysRemaining} d left
                      </Badge>
                    )}
                    {sourceLot?.damagePct === undefined ||
                    sourceLot?.damagePct === null ? null : (
                      <Badge variant="secondary">
                        damage {sourceLot.damagePct}%
                      </Badge>
                    )}
                    {sourceLot?.zoneId === undefined ? null : (
                      <span className={MUTED}>
                        Zone {sourceLot.zoneId}
                        {sourceLot.cutNumber === undefined
                          ? ''
                          : ` · cut ${sourceLot.cutNumber}`}
                      </span>
                    )}
                    <span className="tabular-nums">
                      {row.bunches} {row.unit}
                    </span>
                    {row.valueCents === undefined ? null : (
                      <span className="tabular-nums">
                        market value {money(row.valueCents)} - not the cull
                        price
                      </span>
                    )}
                    {row.disposalCostCents === undefined ? null : (
                      <span className="tabular-nums text-warning">
                        last disposal {money(row.disposalCostCents)}
                      </span>
                    )}
                  </div>
                  {cullActions.length === 0 ? (
                    <p className={`text-[11px] ${MUTED}`}>
                      No cull, disposal or sale action is open. Next:{' '}
                      {toolLabel('sell_direct')} (cull buyer) or{' '}
                      {toolLabel('collect_waste')}.
                    </p>
                  ) : (
                    <div className="mt-1 flex flex-wrap gap-1">
                      {cullActions.map((action) => (
                        <div key={action.id} className="flex flex-col gap-0.5">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={!action.available}
                            title={action.reason ?? action.description}
                            onClick={() =>
                              onOpenAction?.(
                                action.id,
                                flowerCullActionPrefill(action, row),
                              )
                            }
                          >
                            {action.label}
                          </Button>
                          {action.available ? null : (
                            <span className="max-w-48 text-[10px] text-muted-foreground">
                              {action.reason ??
                                action.description ??
                                'Not available now.'}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {disposalCostMissing ? (
            <p className={`text-[11px] ${MUTED}`}>
              No disposal cost is in the recent posting window for at least one
              cull lot - an older posting is not projected, so its cost reads
              absent rather than zero.
            </p>
          ) : null}
          <p className={`text-[11px] ${MUTED}`}>
            Compost is not open to flower cull: windrows are fed from manure
            feedstock, so a cull lot can only go to the cull buyer or paid
            disposal.
          </p>
        </div>
      )}
      <div className="rounded border p-1.5">
        <h4 className={LABEL}>Cooler</h4>
        <p>Cooling preserves grade - it does not upgrade it.</p>
        {lots.some((lot) => lot.flowerWarmHold === true) ? (
          <p className="text-warning">
            {lots.filter((lot) => lot.flowerWarmHold === true).length} lot
            {lots.filter((lot) => lot.flowerWarmHold === true).length === 1
              ? ''
              : 's'}{' '}
            held without serviceable cooling - the engine applies the ambient
            decay rate.
          </p>
        ) : null}
        {(() => {
          const decays = lots
            .map((lot) => lot.flowerDecayPerDay)
            .filter((value): value is number => value !== undefined);
          if (decays.length === 0) return null;
          return (
            <p className="tabular-nums">
              Decay rate {Math.min(...decays)}
              {Math.min(...decays) === Math.max(...decays)
                ? ''
                : `-${Math.max(...decays)}`}{' '}
              vase-day(s)/day
            </p>
          );
        })()}
        {wilting.length === 0 ? null : (
          <p className="text-warning">
            Bunches are wilting - cool them now ({wilting.length} lot
            {wilting.length === 1 ? '' : 's'} at 2 days of vase life or less).
          </p>
        )}
        {coolerTemperatures !== undefined ? (
          <p className="tabular-nums">
            Holding {coolerTemperatures.minC}
            {coolerTemperatures.minC === coolerTemperatures.maxC
              ? ''
              : `-${coolerTemperatures.maxC}`}{' '}
            °C
            {coolerTemperatures.rh.length === 0
              ? ''
              : ` · ${Math.min(...coolerTemperatures.rh)}-${Math.max(
                  ...coolerTemperatures.rh,
                )}% RH`}
          </p>
        ) : hasCooler ? (
          <p className={`${MUTED}`}>
            A cooler is recorded but no holding reading is published for these
            lots.
          </p>
        ) : (
          <div className="space-y-1">
            <p className="text-warning">
              No cooler: flowers hold at ambient
              {minVaseLife === undefined
                ? ''
                : ` - ${minVaseLife} day${minVaseLife === 1 ? '' : 's'} of vase life left`}
              . The florist sale needs a serviceable cooler.
            </p>
            <div className="flex flex-wrap gap-1">
              {coolerAction === undefined ? null : (
                <div className="flex flex-col gap-0.5">
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={!coolerAction.available}
                    title={coolerAction.reason ?? coolerAction.description}
                    onClick={() => onOpenAction?.(coolerAction.id)}
                  >
                    {coolerAction.label}
                  </Button>
                  {coolerAction.available ? null : (
                    <span className="max-w-48 text-[10px] text-muted-foreground">
                      {coolerAction.reason ??
                        coolerAction.description ??
                        'Not available now.'}
                    </span>
                  )}
                </div>
              )}
              {sellAction === undefined ? null : (
                <Button
                  size="sm"
                  variant="outline"
                  title={sellAction.description}
                  onClick={() => onOpenAction?.(sellAction.id)}
                >
                  {sellAction.label}
                </Button>
              )}
            </div>
          </div>
        )}
        {coolerReadout === undefined ? (
          coolerStructure === undefined ? null : (
            <p className="tabular-nums">
              Capacity {coolerStructure.used}/{coolerStructure.capacity}{' '}
              {coolerStructure.capacityUnit} · {coolerStructure.free} free ·
              condition {coolerStructure.condition}%
            </p>
          )
        ) : (
          <p className="tabular-nums">
            Bunch capacity {coolerReadout.heldBunches}/
            {coolerReadout.capacityBunches} · {coolerReadout.remainingBunches}{' '}
            free · condition {coolerReadout.conditionPct}%
            {coolerReadout.failed ? ' · FAILED' : ''} · spoilage ×
            {coolerReadout.spoilageFactor}
          </p>
        )}
        {holdingDays.length === 0 ? null : (
          <p className={`tabular-nums ${MUTED}`}>
            Held {Math.min(...holdingDays)}-{Math.max(...holdingDays)} day(s)
          </p>
        )}
        {enterprise === undefined ? null : (
          <p className={`tabular-nums ${MUTED}`}>
            Cooler cost this year {money(enterprise.coolerCents)}
          </p>
        )}
        {hasCooler && coolerAction !== undefined ? (
          <div className="flex flex-wrap gap-1">
            <Button
              size="sm"
              variant="outline"
              disabled={!coolerAction.available}
              title={coolerAction.reason ?? coolerAction.description}
              onClick={() => onOpenAction?.(coolerAction.id)}
            >
              {coolerAction.label}
            </Button>
            {coolerAction.available ? null : (
              <span className="text-[10px] text-muted-foreground">
                {coolerAction.reason ??
                  coolerAction.description ??
                  'Not available now.'}
              </span>
            )}
          </div>
        ) : null}
        <NotPublished
          field="Decay rate"
          reason="The engine applies cooler decay each night but does not publish a per-day grade-step rate; the vase life left on each lot already carries the decay."
        />
        <NotPublished
          field="Cooler verdict"
          reason="The engine publishes cooler alerts and per-lot readings, not one sellable/warm/failed status; the sale gate above names each block."
        />
      </div>
      {shelfByGrade.length === 0 ? null : (
        <div>
          <h4 className={LABEL}>Shelf by grade</h4>
          <p className="tabular-nums">
            {shelfByGrade
              .map((row) => `${row.word}: ${row.daysLeft} d left`)
              .join(' · ')}
          </p>
        </div>
      )}
      {(() => {
        const catalog = context.desks?.valueAdded?.lineCatalog ?? [];
        const ornamental = catalog.filter((line) =>
          /bouquet|wreath|dried/i.test(line.kind),
        );
        const rows = compareStrip(100, 'flower', ornamental);
        return (
          <div className="space-y-0.5">
            <h4 className={LABEL}>
              Packing lines · example with 100 kg, not the selected lot
            </h4>
            {rows.length === 0 ? (
              <p className={MUTED}>
                No ornamental line profile is published in this context.
              </p>
            ) : (
              <ul className="space-y-0.5">
                {rows.map((row) => (
                  <li key={row.kind} className="flex flex-wrap gap-2">
                    <span>{row.label}</span>
                    <span className="tabular-nums">
                      {row.outputKg} kg out · {money(row.priceCentsPerKg)}/kg ·{' '}
                      {row.shelfLifeDays} d shelf
                    </span>
                    <span className="ml-auto tabular-nums">
                      {money(row.grossCents)} gross (estimate)
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className={`text-[11px] ${MUTED}`}>
              Yield and price are the line register; wrapper cost and labour are
              not included, so this is gross, not a margin.
            </p>
          </div>
        );
      })()}
      {enterprise?.gradeLadder === undefined ||
      enterprise.gradeLadder.length === 0 ? (
        <NotPublished
          field="Price ladder"
          reason="The market register publishes one price per flower product; the A/B/C ladder and the cull price are settlement inputs that are not projected into this view."
        />
      ) : (
        <div>
          <h4 className={LABEL}>Grade ladder</h4>
          <table className="w-full text-xs tabular-nums">
            <caption className="pb-0.5 text-left text-[10px] text-muted-foreground">
              Haircut at each rung. A lot's settled price also applies the
              market quote and its own quality - the settlement ticket is the
              authority.
            </caption>
            <thead>
              <tr className="text-left text-muted-foreground">
                <th scope="col" className="font-medium">
                  Grade
                </th>
                <th scope="col" className="text-right font-medium">
                  Haircut
                </th>
                <th scope="col" className="text-left font-medium">
                  Means
                </th>
              </tr>
            </thead>
            <tbody>
              {enterprise.gradeLadder.map((row) => (
                <tr key={row.grade} className="border-t border-border/50">
                  <th scope="row" className="py-0.5 text-left font-normal">
                    {gradeWord(row.grade)}
                  </th>
                  <td className="py-0.5 text-right">{row.haircutPct}%</td>
                  <td className="py-0.5 text-left text-muted-foreground">
                    {gradeMeaning(row.grade) ?? 'description not published'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className={`mt-1 text-[11px] ${MUTED}`}>
            The grade is engine-derived from the lot&apos;s measurements, so a
            bunch cannot be relabelled upward. The cut date and stand health
            that fixed the grade are not published in this view.
          </p>
        </div>
      )}
      <p className={`text-[11px] ${MUTED}`}>
        Buyer rule: cull bunches never sell at the premium florist outlet - the
        sale is refused and routed to the cull channel (sell direct) or
        disposal.
      </p>
      <NotPublished
        field="Bouquet, wreath and dried margins"
        reason="Recipes, wrapper costs and output values are not projected; no margin is guessed."
      />
    </section>
  );
}
