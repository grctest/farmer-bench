/**
 * Fixed-seed 365-day season probe for the florist-direct bunch lens.
 * Ticks a full year through the real dispatcher, injecting one fresh
 * `florist_a` bunch lot per day (so the channel, not cooler decay, is the
 * variable under test) and selling 100 bunches to `florist_direct`.
 * Records cash, buyer standing and cumulative revenue so the season-level
 * standing trajectory (previously always -2 per sale) is observable.
 */

import { getBuyerStanding } from '../../../../src/farmbench/engine/buyer-standing.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildFlowerCoolerStructure } from '../../../../src/farmbench/engine/infrastructure-assets.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = process.argv[2] ?? '1';
const seasonDays = Number(process.argv[3] ?? '30');
const run = await createRun({ seed });
const session = createSession(run);
(session.run as { state: unknown }).state = buildFlowerCoolerStructure(
  session.run.state,
  { clock: session.run.state.clock },
);

const cashStart = session.run.state.finance.cashCents;
let okDays = 0;
let failedDays = 0;
let revenueCents = 0;
let labourCents = 0;
const failureCodes = new Map<string, number>();
const milestones: Record<string, unknown>[] = [];

for (let day = 1; day <= seasonDays; day += 1) {
  const current = session.run.state;
  const lotId = `FL-SEASON-${day}`;
  (session.run as { state: unknown }).state = {
    ...current,
    inventory: [
      ...current.inventory,
      {
        id: lotId,
        productId: 'cut_flowers',
        quantity: 100,
        unit: 'bunch',
        grade: 'florist_a',
        valueCents: 65_000,
        storageStructureId: 'flower_cooler',
        storageQuality: {
          handlingClass: 'ornamental',
          flowerQuality: {
            grade: 'florist_a',
            turgorPct: 92,
            stemLengthCm: 60,
            bloomCount: 5,
            damagePct: 2,
            initialVaseLifeDays: 7,
            remainingVaseLifeDays: 7,
          },
        },
      },
    ],
  };
  const sale = await invokeTool(session, 'sell_direct', {
    channel: 'florist_direct',
    crop: 'cut_flowers',
    quantity: 100,
    lotId,
  });
  if (sale.ok) {
    okDays += 1;
    const data = sale.data as Record<string, unknown>;
    if (typeof data['revenueCents'] === 'number') {
      revenueCents += data['revenueCents'];
    }
    if (typeof data['labourCents'] === 'number') {
      labourCents += data['labourCents'];
    }
  } else {
    failedDays += 1;
    const code = String(sale.code);
    failureCodes.set(code, (failureCodes.get(code) ?? 0) + 1);
  }
  const standing = getBuyerStanding(session.run.state, 'florist_direct');
  if (
    day === 1 ||
    day === Math.floor(seasonDays / 3) ||
    day === Math.floor((2 * seasonDays) / 3) ||
    day === seasonDays
  ) {
    milestones.push({
      day,
      cashCents: session.run.state.finance.cashCents,
      standing: standing.score,
      deliveryStanding: standing.deliveryStanding,
      revenueCents,
      labourCents,
    });
  }
  if (day < seasonDays) {
    await invokeTool(session, 'advance_one_day', {});
  }
}

console.log(
  JSON.stringify({
    label: `${seasonDays}-day florist season`,
    seed,
    okDays,
    failedDays,
    failureCodes: Object.fromEntries(failureCodes),
    cashStart,
    cashEnd: session.run.state.finance.cashCents,
    cashDelta: session.run.state.finance.cashCents - cashStart,
    revenueCents,
    labourCents,
    finalStanding: getBuyerStanding(session.run.state, 'florist_direct').score,
    milestones,
  }),
);
