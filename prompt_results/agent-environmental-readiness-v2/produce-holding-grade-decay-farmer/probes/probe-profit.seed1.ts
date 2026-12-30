/**
 * Stage 5 profit probe (seed 1): does a decayed produce lot settle at a lower
 * price through every outlet, with a fixed-seed cool-vs-warm counterfactual?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/produce-holding-grade-decay-farmer/probes/probe-profit.seed1.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { settledLotPriceCents } from '../../../../src/farmbench/engine/market-sale-paths.ts';
import {
  HARVEST_DAY,
  SEED,
  PUMPKIN_LOT_ID,
  makeProduceLot,
  runNightTick,
  sessionWithLot,
  summarizeLot,
  invoke,
} from './produce-probe-helpers.ts';
import type { Catalog } from './produce-probe-helpers.ts';
import type { ToolSession } from '../../../../src/farmbench/runner/dispatcher.ts';

interface HoldCondition {
  readonly label: string;
  readonly temperatureC: number;
  readonly relativeHumidityPct: number;
  readonly nights: number;
}

const conditions: readonly HoldCondition[] = [
  { label: 'fresh_no_hold', temperatureC: 11.5, relativeHumidityPct: 72.5, nights: 0 },
  { label: 'cool_hold_7n', temperatureC: 11.5, relativeHumidityPct: 72.5, nights: 7 },
  { label: 'warm_hold_7n', temperatureC: 20, relativeHumidityPct: 80, nights: 7 },
  { label: 'chilled_hold_7n', temperatureC: 4, relativeHumidityPct: 72.5, nights: 7 },
];

async function heldSession(catalog: Catalog, condition: HoldCondition, quantity: number): Promise<ToolSession> {
  const lot = makeProduceLot({
    storedDay: HARVEST_DAY,
    temperatureC: condition.temperatureC,
    relativeHumidityPct: condition.relativeHumidityPct,
    quantity,
  });
  const session = await sessionWithLot(catalog, lot, HARVEST_DAY + 1, 'morning');
  for (let offset = 1; offset <= condition.nights; offset += 1) {
    runNightTick(session, HARVEST_DAY + offset);
  }
  // Reset to a daytime selling phase on the day after the hold window.
  const sellDay = HARVEST_DAY + condition.nights + 1;
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: { ...session.run.state.clock, yearIndex: 0, day: sellDay, phase: 'evening', ticks: (sellDay - 1) * 4 + 2 },
    },
  };
  return session;
}

async function saleCase(
  catalog: Catalog,
  condition: HoldCondition,
  outlet: 'sell_spot' | 'sell_direct_local' | 'sell_direct_csa',
  quantity: number,
  signed: boolean,
) {
  const session = await heldSession(catalog, condition, quantity);
  const sellDay = session.run.state.clock.day;
  const contract =
    !signed
      ? null
      : await invoke(session, 'sign_marketing_contract', {
          crop: 'pumpkin',
          buyer: 'food_hub',
          quantity,
          deliveryDay: Math.min(365, sellDay + 30),
        });
  const lotBefore = session.run.state.inventory.find((entry) => entry.id === PUMPKIN_LOT_ID);
  const navBefore = computeNav(session.run.state).total;
  const cashBefore = session.run.state.finance.cashCents;
  const args: Record<string, unknown> =
    outlet === 'sell_spot'
      ? { crop: 'pumpkin', lotId: PUMPKIN_LOT_ID, quantity }
      : outlet === 'sell_direct_local'
        ? { channel: 'direct_local', crop: 'pumpkin', lotId: PUMPKIN_LOT_ID, quantity }
        : { channel: 'direct_csa', crop: 'pumpkin', lotId: PUMPKIN_LOT_ID, quantity };
  const result = await invoke(session, outlet === 'sell_spot' ? 'sell_spot' : 'sell_direct', args);
  const cashAfter = session.run.state.finance.cashCents;
  return {
    signedContract: contract === null ? null : { code: contract.code, id: (contract.data as Record<string, unknown>)?.['id'] ?? null },
    outlet,
    condition: condition.label,
    quantity,
    lotBefore: summarizeLot(lotBefore),
    navBeforeCents: navBefore,
    saleCode: result.code,
    saleData: result.data,
    cashDeltaCents: cashAfter - cashBefore,
    realizedCentsPerUnit:
      quantity > 0 ? Math.round(((cashAfter - cashBefore) / quantity) * 1000) / 1000 : null,
  };
}

const catalog = await loadCatalogBundle();
const results: Array<Record<string, unknown>> = [];
for (const condition of conditions) {
  results.push(await saleCase(catalog, condition, 'sell_spot', 5000, true));
  results.push(await saleCase(catalog, condition, 'sell_direct_local', 5000, true));
  results.push(await saleCase(catalog, condition, 'sell_direct_csa', 500, true));
}

// Reachability of the same outlets WITHOUT a signed buyer contract.
const unsigned: Array<Record<string, unknown>> = [];
for (const condition of conditions) {
  unsigned.push(await saleCase(catalog, condition, 'sell_spot', 5000, false));
  unsigned.push(await saleCase(catalog, condition, 'sell_direct_local', 5000, false));
}


// Outlet reachability probes on the same fresh lot.
const limitSession = await heldSession(catalog, conditions[0]!, 5000);
const limitOrder = await invoke(limitSession, 'place_limit_order', {
  crop: 'pumpkin',
  lotId: PUMPKIN_LOT_ID,
  quantity: 500,
  priceCents: 4,
});

const contractSession = await heldSession(catalog, conditions[0]!, 5000);
const contract = await invoke(contractSession, 'sign_marketing_contract', {
  crop: 'pumpkin',
  buyer: 'food_hub',
  quantity: 500,
  deliveryDay: 320,
});

// Rounding seam: how much storage loss must accrue before a 4 c/lb pumpkin
// quote actually moves under `settledLotPriceCents`.
const roundingTable = [0, 0.05, 0.1, 0.11, 0.125, 0.13, 0.15, 0.2, 0.22, 0.37].map(
  (loss) => {
    const priced = settledLotPriceCents({
      quantity: 5000,
      valueCents: Math.round(20000 * (1 - loss)),
      cropId: 'pumpkin',
      lotId: PUMPKIN_LOT_ID,
      hasStateSignedBuyer: true,
      storageQuality: {
        storageLossPct: loss,
      },
      basePriceCentsPerUnit: 4,
      grade: 'US No. 1',
      marketPriceCentsPerUnit: 4,
    });
    return {
      storageLossPct: loss,
      settledPriceCentsPerUnit: priced.priceCentsPerUnit,
      quotedMarketPriceCents: priced.gradeAdjustedMarketPriceCents,
    };
  },
);

const out = {
  seed: SEED,
  roundingTable,
  window: { harvestDay: HARVEST_DAY, holdNights: [0, 7] },
  results,
  unsignedReachability: unsigned,
  outletReachability: {
    limitOrder: { code: limitOrder.code, data: limitOrder.data },
    marketingContract: { code: contract.code, data: contract.data },
  },
  counterfactual: {
    spotFreshVsCool: {
      freshCentsPerLb:
        (results.find((r) => r['outlet'] === 'sell_spot' && r['condition'] === 'fresh_no_hold')?.['realizedCentsPerUnit']),
      coolCentsPerLb:
        (results.find((r) => r['outlet'] === 'sell_spot' && r['condition'] === 'cool_hold_7n')?.['realizedCentsPerUnit']),
      warmCentsPerLb:
        (results.find((r) => r['outlet'] === 'sell_spot' && r['condition'] === 'warm_hold_7n')?.['realizedCentsPerUnit']),
    },
  },
};

console.log(JSON.stringify(out, null, 2));
