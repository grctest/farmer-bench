/**
 * Fixed-seed probe for stage 6 (settlement) of the grain-bin dust-fire farmer
 * lens (prompt 51): do smoke-damaged grades, mycotoxin sample grades and wet
 * spoilage actually reach delivered bushels and revenue?
 * Run: bun prompt_results/agent-environmental-readiness-v2/grain-bin-dust-fire-farmer/probes/probe-settlement.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });

function lotState(lot: Record<string, unknown>, day = 300): FarmState {
  return {
    ...run.state,
    clock: { ...run.state.clock, day, phase: 'evening', ticks: (day - 1) * 4 + 2 },
    inventory: [
      {
        id: 'LOT-X',
        productId: 'corn',
        quantity: 1_000,
        unit: 'bu',
        valueCents: 500_000,
        moisturePct: 14,
        grade: 'US No. 1',
        storageQuality: {
          cropId: 'corn',
          handlingClass: 'grain',
          moisturePct: 14,
          storedYearIndex: 0,
          storedDay: 250,
          storageLossPct: 0,
        },
        ...lot,
      },
    ] as FarmState['inventory'],
  };
}

async function sell(label: string, lot: Record<string, unknown>, quantity = 1000) {
  const session = createSession({ ...run, state: lotState(lot) });
  const cashBefore = session.run.state.finance.cashCents;
  const result = await invokeTool(session, 'sell_spot', {
    crop: 'corn',
    lotId: 'LOT-X',
    quantity,
  });
  const after = session.run.state;
  const data = result.data as any;
  return {
    label,
    code: result.code,
    cashDeltaCents: after.finance.cashCents - cashBefore,
    resultFields: {
      grade: data?.grade ?? null,
      priceCentsPerUnit: data?.priceCentsPerUnit ?? null,
      effectivePriceCentsPerUnit: data?.effectivePriceCentsPerUnit ?? null,
      mycotoxinRisk: data?.mycotoxinRisk ?? null,
      mycotoxinSuspect: data?.mycotoxinSuspect ?? null,
      grossQuantity: data?.grossQuantity ?? null,
      paidQuantity: data?.paidQuantity ?? null,
      scaleShrinkQuantity: data?.scaleShrinkQuantity ?? null,
      grossRevenueCents: data?.grossRevenueCents ?? null,
      dryingFeeCents: data?.dryingFeeCents ?? null,
      netRevenueCents: data?.netRevenueCents ?? null,
    },
    remainingLots: after.inventory.length,
  };
}

const out: Record<string, unknown> = {
  seed,
  settlements: [
    await sell('sound US No. 1 dry 14%', {}),
    await sell('smoke_damaged dry 14%', { grade: 'smoke_damaged' }),
    await sell('wet 22% 60h (sample gate)', {
      moisturePct: 22,
      wetHoldingHours: 60,
      wetHoldingLimitHours: 72,
    }),
    await sell('smoke_damaged + wet 22% 60h', {
      grade: 'smoke_damaged',
      moisturePct: 22,
      wetHoldingHours: 60,
      wetHoldingLimitHours: 72,
    }),
    await sell(
      'smoke_damaged after 15-night spoilage (634 bu)',
      {
        grade: 'smoke_damaged',
        quantity: 634,
        moisturePct: 22,
        wetHoldingHours: 135,
        wetHoldingLimitHours: 72,
      },
      634,
    ),
  ],
};

// Also compare a smoke-damaged lots' quote vs grade-1 through get_storage_status.
const statusSession = createSession({
  ...run,
  state: lotState({ grade: 'smoke_damaged' }),
});
const status = await invokeTool(statusSession, 'get_storage_status', {});
out.smokeStatus = (status.data as any)?.lots?.[0] ?? null;

console.log(JSON.stringify(out, null, 2));
