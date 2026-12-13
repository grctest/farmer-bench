import type { TurnContext } from '@/api/types.ts';
import { NotPublished } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { flowerSaleGate } from '@/game/flower-plan';
import type { GameActionView } from '@/game/types';
import { money } from '@/lib/format';
import { SaleGateBanner } from './sale-gate-banner';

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
 * publishes: graded storage lots and the flower-enterprise budget. The cooler
 * decay rate, per-grade price ladder and recipe margins are named as not
 * published instead of being reconstructed.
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
                      vase {lot.vaseLifeDaysRemaining} d left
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
                  {lot.turgorPct === undefined || lot.turgorPct === null
                    ? ''
                    : ` - turgor ${lot.turgorPct}%`}
                  {lot.damagePct === undefined || lot.damagePct === null
                    ? ''
                    : `, damage ${lot.damagePct}%`}
                  {' · '}stems and blooms are not published in this slice.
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
      <div className="rounded border p-1.5">
        <h4 className={LABEL}>Cooler</h4>
        <p>Cooling preserves grade - it does not upgrade it.</p>
        {wilting.length === 0 ? null : (
          <p className="text-warning">
            Bunches are wilting - cool them now ({wilting.length} lot
            {wilting.length === 1 ? '' : 's'} at 2 days of vase life or less).
          </p>
        )}
        <NotPublished
          field="Cooler temperature and decay"
          reason="FlowerEnterpriseView publishes budget rows only; the cooler reading and the grades-per-week decay rate are not projected. The vase life left on each lot already carries the decay."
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
      <NotPublished
        field="Price ladder"
        reason="The market register publishes one price per flower product; the A/B/C ladder and the cull price are settlement inputs that are not projected into this view."
      />
      <NotPublished
        field="Bouquet, wreath and dried margins"
        reason="Recipes, wrapper costs and output values are not projected; no margin is guessed."
      />
    </section>
  );
}
