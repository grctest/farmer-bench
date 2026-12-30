/**
 * Stage 6 price and terms probe (prompt 54).
 * Do neighbour complaints change real prices, contract eligibility or access
 * beyond the standing number, at the public tool surface?
 * Run: bun prompt_results/agent-environmental-readiness-v2/nuisance-complaint-farmer/probes/probe-price-terms.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  adjustNeighbourStanding,
  communityStandingBand,
  communityStandingMultiplier,
  communityTermsMultiplier,
} from '../../../../src/farmbench/engine/community.ts';

const catalog = await loadCatalogBundle();
const base = await createRun({ seed: '1', catalog });

function withStanding(standing: number, extra: Record<string, unknown> = {}) {
  const state = adjustNeighbourStanding(
    base.state,
    'neighbour-hansen',
    standing - 50,
    base.state.clock,
  );
  return { ...state, ...extra };
}

async function buyAt(standing: number) {
  const state = withStanding(standing);
  const session = createSession({ ...base, state });
  const res = await invokeTool(session, 'trade_with_neighbour', {
    action: 'buy',
    neighbourId: 'neighbour-hansen',
    product: 'diesel',
    quantity: 100,
  });
  return {
    standing,
    code: res.code,
    unitPriceCents: (res.data as any)?.unitPriceCents,
    totalCents: (res.data as any)?.totalCents,
  };
}

const hayLot = {
  id: 'LOT-SELL-1',
  productId: 'hay',
  quantity: 1000,
  unit: 'kg' as const,
  valueCents: 18_000,
};

async function sellAt(standing: number) {
  const state = withStanding(standing, { inventory: [...base.state.inventory, hayLot] });
  const session = createSession({ ...base, state });
  const res = await invokeTool(session, 'trade_with_neighbour', {
    action: 'sell',
    neighbourId: 'neighbour-hansen',
    product: 'hay',
    quantity: 100,
  });
  return {
    standing,
    code: res.code,
    unitPriceCents: (res.data as any)?.unitPriceCents,
    totalCents: (res.data as any)?.totalCents,
    error: res.code === 'OK' ? undefined : res.data,
  };
}

const buyTable = [];
for (const standing of [0, 20, 50, 80, 100]) {
  buyTable.push(await buyAt(standing));
}
const sellTable = [];
for (const standing of [0, 20, 50, 80, 100]) {
  sellTable.push(await sellAt(standing));
}

// Access-style flags: standing band and co-op premium eligibility threshold.
const bandTable = [0, 14, 15, 34, 35, 64, 65, 84, 85, 100].map((standing) => ({
  standing,
  band: communityStandingBand(standing),
  coopPremiumEligible: standing >= 65,
  buyMultiplier: communityTermsMultiplier(standing),
  sellMultiplier: communityStandingMultiplier(standing),
}));

const coopChannel = catalog.markets.channels.find(
  (c: any) => c.id === 'coop_contract',
);

const out = {
  seed: '1',
  buyDiesel100LFromNeighbour: buyTable,
  sellHay100kgToNeighbour: sellTable,
  standingBandTable: bandTable,
  coopChannelPremiumPct: (coopChannel as any)?.price_premium_pct ?? null,
  coopPremiumNeighbourBandConstant: 'friendly (>=65)',
  salePriceRange: {
    minMultiplier: communityStandingMultiplier(0),
    maxMultiplier: communityStandingMultiplier(100),
    buyTermsMin: communityTermsMultiplier(100),
    buyTermsMax: communityTermsMultiplier(0),
  },
};
console.log(JSON.stringify(out, null, 2));
