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
import type { GameActionView } from '@/game/types';
import { money, titleCase } from '@/lib/format';
import { SaleGateBanner } from './sale-gate-banner';

// @lat: [[operator-dashboard#Web client#Components#Florist bench]]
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

const gradeWord = (grade: string | null | undefined): string =>
  grade === null || grade === undefined
    ? 'ungraded'
    : (GRADE_WORD[grade] ?? grade);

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
  const lots = (context.desks?.storage?.lots ?? []).filter(
    (lot) => lot.flowerGrade !== undefined || lot.flowerUnit !== undefined,
  );
  // The flower-enterprise slice is always present, so an empty budget must not
  // put a florist bench on every processing desk. Show it only for a grower
  // with flower crop rows or flower lots.
  const activeEnterprise =
    enterprise !== undefined && enterprise.byCrop.length > 0;
  if (lots.length === 0 && !activeEnterprise) return null;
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
  const coolerTemps = lots
    .map((lot) => lot.holdingTempC)
    .filter((temp): temp is number => temp !== undefined);
  const coolerTemperatures =
    coolerTemps.length === 0
      ? undefined
      : {
          minC: Math.min(...coolerTemps),
          maxC: Math.max(...coolerTemps),
          rh: lots
            .map((lot) => lot.holdingRhPct)
            .filter((rh): rh is number => rh !== undefined),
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
    coolerAlert;
  const coolerAction = actions.find((action) =>
    /cooler/i.test(`${action.toolName} ${action.label} ${action.description}`),
  );
  const sellAction = actions.find(
    (action) => /sell/i.test(action.toolName) && action.available,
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
  return (
    <section
      aria-label="Florist bench"
      className="space-y-2 rounded border p-2 text-xs"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <h3 className="font-medium">Florist bench</h3>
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
          {enterprise.byCrop.map((row) => (
            <p
              key={`${row.cropId}-${row.yearIndex}`}
              className={`tabular-nums ${MUTED}`}
            >
              {row.cropId}: {row.cutCount} cuts · {row.bunchesOnHand} on hand ·
              cull {row.cullSharePct}% · cap {row.demandCapBunches} · headroom{' '}
              {row.headroomBunches}
              {row.costStack.length === 0
                ? ''
                : ` · ${row.costStack
                    .map((line) => `${line.line} ${money(line.amountCents)}`)
                    .join(', ')}`}
            </p>
          ))}
          {enterprise.enablingTools === undefined ? null : (
            <p className={`text-[11px] ${MUTED}`}>
              Next: {enterprise.enablingTools.join(' · ')}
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
            ].filter((entry): entry is string => entry !== undefined);
            return (
              <li key={lot.lotId} className="rounded border p-1.5">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-mono">{lot.lotId}</span>
                  <Badge variant="outline">{gradeWord(lot.flowerGrade)}</Badge>
                  <span className="tabular-nums">
                    {lot.quantity} {lot.unit}
                  </span>
                  {lot.vaseLifeDaysRemaining === undefined ||
                  lot.vaseLifeDaysRemaining === null ? null : (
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
                      : `${money(price.priceCents)}/${price.unit ?? lot.unit}`}
                  </span>
                </div>
                <p className={`text-[11px] ${MUTED}`}>
                  {gradeWord(lot.flowerGrade)}
                  {details.length === 0 ? '' : ` - ${details.join(', ')}`}
                  {lot.stemLengthCm === undefined &&
                  lot.bloomCount === undefined
                    ? ' - stems and blooms are not published in this slice.'
                    : ''}
                </p>
                <p className="text-[11px]">
                  {gradeLadder(lot.flowerGrade, FLORIST_GRADE_LADDER).rungs.map(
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
                    Sale gate · {lot.lotId}
                  </summary>
                  <SaleGateBanner
                    gate={flowerSaleGate(lot, storageAlerts)}
                    actions={actions}
                    onOpenAction={onOpenAction}
                  />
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
            {cullRows.map((row) => (
              <li key={row.lotId} className="rounded border p-1.5">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span>{titleCase(row.productId)}</span>
                  <Badge variant="destructive">cull</Badge>
                  <span className="tabular-nums">
                    {row.bunches} {row.unit}
                  </span>
                  {row.valueCents === undefined ? null : (
                    <span className="tabular-nums">
                      value {money(row.valueCents)}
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
                    No cull, disposal or sale action is open. Next: sell_direct
                    (cull buyer) or collect_waste.
                  </p>
                ) : (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {cullActions.map((action) => (
                      <Button
                        key={action.id}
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
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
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
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!coolerAction.available}
                  title={coolerAction.reason ?? coolerAction.description}
                  onClick={() => onOpenAction?.(coolerAction.id)}
                >
                  {coolerAction.label}
                </Button>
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
        <NotPublished
          field="Decay rate"
          reason="The engine applies cooler decay each night but does not publish a per-day grade-step rate; the vase life left on each lot already carries the decay."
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
            <h4 className={LABEL}>Packing lines · 100 kg of flower input</h4>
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
              </tr>
            </thead>
            <tbody>
              {enterprise.gradeLadder.map((row) => (
                <tr key={row.grade} className="border-t border-border/50">
                  <th scope="row" className="py-0.5 text-left font-normal">
                    {gradeWord(row.grade)}
                  </th>
                  <td className="py-0.5 text-right">{row.haircutPct}%</td>
                </tr>
              ))}
            </tbody>
          </table>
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
