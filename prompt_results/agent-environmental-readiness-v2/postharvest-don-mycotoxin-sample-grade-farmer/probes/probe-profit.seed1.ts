/**
 * Fixed-seed probe for stage 5 of the postharvest DON mycotoxin sample-grade
 * farmer lens (prompt 63): does the sample dockage reach cash exactly once,
 * does a cool dry bin beat a warm wet one, and can the agent actually reach
 * the cool dry state through the public storage tools?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/postharvest-don-mycotoxin-sample-grade-farmer/probes/probe-profit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { createMarketSystem } from '../../../../src/farmbench/engine/market-system.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import {
  mycotoxinRiskIndex,
  mycotoxinRiskContextForLot,
} from '../../../../src/farmbench/engine/drying.ts';
import { lotBinTemperatureC } from '../../../../src/farmbench/engine/food-safety.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed });
const market = [createMarketSystem(catalog.grainHandling)];

type LotOverrides = Record<string, unknown>;

function makeLot(overrides: LotOverrides = {}): FarmState['inventory'][number] {
  return {
    id: 'LOT-1',
    productId: 'winter_wheat',
    quantity: 100,
    unit: 'bu',
    valueCents: 0,
    moisturePct: 16,
    grade: 'US No. 1',
    storageStructureId: 'BIN-1',
    storageQuality: {
      cropId: 'winter_wheat',
      handlingClass: 'grain',
      moisturePct: 16,
      storedYearIndex: 0,
      storedDay: 250,
      storageLossPct: 0,
    },
    grainTemperatureC: 30,
    wetHoldingHours: 60,
    wetHoldingLimitHours: 72,
    ...overrides,
  } as FarmState['inventory'][number];
}

function stateWith(overrides: LotOverrides = {}, day = 300, phase: 'evening' | 'afternoon' = 'evening'): FarmState {
  return {
    ...run.state,
    clock: {
      ...run.state.clock,
      day,
      yearIndex: 0,
      phase,
      ticks: (day - 1) * 4 + (phase === 'evening' ? 2 : 1),
    },
    structures: [
      ...run.state.structures,
      {
        id: 'BIN-1',
        name: 'Probe bin',
        capacity: 20_000,
        capacityUnit: 'bu',
        condition: 95,
        resaleValueCents: 50_000,
      },
    ],
    inventory: [makeLot(overrides)],
  } as FarmState;
}

async function elevatorSale(overrides: LotOverrides, stripWet = false) {
  const state = stateWith(overrides);
  if (stripWet) {
    const clean = { ...state.inventory[0] } as Record<string, unknown>;
    delete clean['wetHoldingHours'];
    delete clean['wetHoldingLimitHours'];
    state.inventory = [clean] as FarmState['inventory'];
  }
  const session = createSession({ ...run, state });
  const cashBefore = session.run.state.finance.cashCents;
  const postingsBefore = session.run.state.ledger.postings.length;
  const result = await invokeTool(session, 'settle_elevator', { lotId: 'LOT-1' });
  const data = result.data as Record<string, unknown>;
  const ticket = data['settlementTicket'] as
    | { lines?: readonly { label: string; amountCents: number }[]; netCents?: number }
    | undefined;
  const ledgerEntries = session.run.state.ledger.postings
    .slice(postingsBefore)
    .map((posting) => ({
      memo: posting.memo,
      onceKey: posting.onceKey ?? null,
      entries: posting.entries,
    }));
  return {
    code: result.code,
    grade: data['grade'] ?? null,
    priceCentsPerUnit: data['priceCentsPerUnit'] ?? null,
    paidQuantity: data['paidQuantity'] ?? null,
    netRevenueCents: data['netRevenueCents'] ?? data['revenueCents'] ?? null,
    cashDeltaCents: session.run.state.finance.cashCents - cashBefore,
    ticketLines: ticket?.lines ?? [],
    ticketNetCents: ticket?.netCents ?? null,
    ledgerEntryCountForLot: ledgerEntries.length,
    ledgerPostings: ledgerEntries,
    mycotoxinLinePresent: (ticket?.lines ?? []).some((line) =>
      line.label.includes('mycotoxin'),
    ),
  };
}

const warmWet = await elevatorSale({
  storageStructureId: 'elevator',
  moisturePct: 16,
  grainTemperatureC: 30,
  wetHoldingHours: 60,
  wetHoldingLimitHours: 72,
});
const coolDry = await elevatorSale(
  {
    storageStructureId: 'elevator',
    moisturePct: 12,
    grainTemperatureC: 15,
  },
  true,
);

// Remediation reachability: can the agent dry/aerate the wet clock off the lot?
async function tryStorageAction(
  label: string,
  day: number,
  args: Record<string, unknown>,
) {
  const state = stateWith({}, day, 'afternoon');
  const session = createSession({ ...run, state });
  const result = await invokeTool(session, 'manage_storage', args);
  return {
    label,
    code: result.code,
    data: result.data,
    moistureAfter: session.run.state.inventory[0]?.moisturePct ?? null,
    wetHoursAfter: session.run.state.inventory[0]?.wetHoldingHours ?? null,
  };
}

const remediation = [
  await tryStorageAction('dry 16%->13.5% day 300', 300, {
    action: 'dry',
    lotId: 'LOT-1',
    targetMoisturePct: 13.5,
  }),
  await tryStorageAction('dry_batch 16%->13.5% day 300', 300, {
    action: 'dry_batch',
    lotId: 'LOT-1',
    targetMoisturePct: 13.5,
  }),
  await tryStorageAction('aerate 24h on dry air day 143', 143, {
    action: 'aerate',
    lotId: 'LOT-1',
    airflowHours: 24,
  }),
];

// Night pass accumulation: wet-holding hours and risk climb while stored.
let state = stateWith({}, 300, 'evening');
const nightTrace: { day: number; moisturePct: number | null; wetHoldingHours: number | null; riskIndex: number | null; grade: string | null }[] = [];
for (let day = 300; day <= 303; day++) {
  state = {
    ...state,
    clock: { ...state.clock, day, phase: 'night', ticks: (day - 1) * 4 + 3 },
  };
  state = runTick(state, market, { seed }, undefined, { validate: false });
  const lot = state.inventory.find((candidate) => candidate.id === 'LOT-1');
  if (lot === undefined || lot.quantity <= 0) break;
  nightTrace.push({
    day,
    moisturePct: lot.moisturePct ?? null,
    wetHoldingHours: lot.wetHoldingHours ?? null,
    riskIndex:
      typeof lot.moisturePct === 'number'
        ? Math.round(
            mycotoxinRiskIndex(
              lot.moisturePct,
              lotBinTemperatureC(lot),
              lot.wetHoldingHours ?? 0,
              mycotoxinRiskContextForLot(lot),
            ),
          )
        : null,
    grade: lot.grade ?? null,
  });
}

console.log(
  JSON.stringify(
    {
      seed,
      counterfactual: {
        warmWet,
        coolDry,
        revenueAdvantageCents:
          (coolDry.netRevenueCents ?? 0) - (warmWet.netRevenueCents ?? 0),
      },
      onceOnlyDockage: {
        ticketLines: warmWet.ticketLines,
        ticketNetCents: warmWet.ticketNetCents,
        cashDeltaCents: warmWet.cashDeltaCents,
        ledgerEntryCountForLot: warmWet.ledgerEntryCountForLot,
        ledgerPostings: warmWet.ledgerPostings,
        mycotoxinLinePresent: warmWet.mycotoxinLinePresent,
      },
      remediation,
      nightTrace,
    },
    null,
    2,
  ),
);
