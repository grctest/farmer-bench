# Stage 4 - Standing interaction

- Status: **advisory-only** (standing is computed, persisted and displayed, but the florist premium it scales never reaches settled bunch cash; the demand path ignores standing entirely).
- Fixed seed: `--seed 1`; repeated with `runConfig.weatherSeed = '2'` (sale path draws no RNG, demand cap does: 249 bunches at seed 1 vs 211 at seed 2, standing result unchanged).
- Observed ledger delta: standing 50 vs 100 on the same `florist_a` lot: **identical** `priceCentsPerUnit 325`, `revenueCents 3,250`, `cashDelta +2,650`, inventory -10.  A handler-level control with the booked value removed pays 709c at standing 50 and 738c at standing 100 - proving the cap, not the standing math, is the blocker.
- Source symbols inspected: `direct-channels.ts#directPremiumPct` (87-93), `#directSalePriceCents` (96-107), `#clampStanding` (203-205), `market-channels.ts` standing read (961-962), channel price (1192-1196), standing write (1307-1335), `buyer-standing.ts#getBuyerStanding` (153-214), `#standingKeyForBuyer` (62-79), `#recordBuyerSale` (243-253), `flower-enterprise.ts#settleFloristDemand` (470-671, price at 539-569), `apiary-quality.ts#buyerStandingPriceMultiplier` (535-546) with honey sale `registry-livestock-sales.ts` (1123, 1229).

## Probe command

```sh
cd /workspace/farmer-bench && bun -e "$(cat <<'PROBE'
import { loadCatalogBundle } from './src/farmbench/catalog/loader.ts';
import { buildStartingState } from './src/farmbench/engine/scenario.ts';
import { buildFlowerCoolerStructure } from './src/farmbench/engine/infrastructure-assets.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
const catalog = await loadCatalogBundle();
let base = buildStartingState(catalog);
base = buildFlowerCoolerStructure(base, { clock: base.clock });
const mkLot = (id, grade, valuePerBunch) => ({ id, productId: 'cut_flowers', quantity: 100, unit: 'bunch', grade,
  valueCents: Math.round(100 * valuePerBunch), storageStructureId: 'flower_cooler',
  storageQuality: { cropId: 'cut_flowers', storedYearIndex: base.clock.yearIndex, storedDay: base.clock.day, handlingClass: 'ornamental',
    flowerQuality: { grade, turgorPct: 90, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 } } });
const runProbe = async (label, lot, args, standing) => {
  let state = { ...base, inventory: [...base.inventory, lot] };
  if (standing !== undefined) state = { ...state, extendedSystems: { ...state.extendedSystems, marketSalePaths: { contracts: 0, counterpartyStanding: { florist_direct: standing } } } };
  const session = createSession({ state, catalog });
  const cash0 = session.run.state.finance.cashCents;
  const env = await invokeTool(session, args.tool, args.args);
  console.log(JSON.stringify({ label, code: env.code, price: env.data?.priceCentsPerUnit, standing: env.data?.standing,
    nextStanding: env.data?.nextStanding, revenue: env.data?.revenueCents, cashDelta: session.run.state.finance.cashCents - cash0 }));
};
await runProbe('A standing50 book325',  mkLot('FL-D1','florist_a',325), { tool:'sell_direct', args:{ channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-D1' } }, 50);
await runProbe('B standing100 book325', mkLot('FL-D2','florist_a',325), { tool:'sell_direct', args:{ channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-D2' } }, 100);
await runProbe('C standing50 book650',  mkLot('FL-D3','florist_a',650), { tool:'sell_direct', args:{ channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-D3' } }, 50);
await runProbe('D standing100 book650', mkLot('FL-D4','florist_a',650), { tool:'sell_direct', args:{ channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-D4' } }, 100);
PROBE
)"
```

Observed: `A price 325`, `B price 325`, `C price 650`, `D price 650`. `directSalePriceCents(650, 18, 50) = 709`, `(650, 18, 100) = 767` - the standing-scaled channel quote exists but is never the payable.

Control probe (handler level - the dispatcher's NAV assembly rejects a synthetic flower lot with no booked value, so this one invokes the registered handler directly). It shows standing *does* reach price when the booked value is absent:

```sh
cd /workspace/farmer-bench && bun -e "$(cat <<'PROBE'
import { loadCatalogBundle } from './src/farmbench/catalog/loader.ts';
import { buildStartingState } from './src/farmbench/engine/scenario.ts';
import { buildFlowerCoolerStructure } from './src/farmbench/engine/infrastructure-assets.ts';
import { marketChannelsToolEntries } from './src/farmbench/tools/registry/market-channels.ts';
const catalog = await loadCatalogBundle();
let base = buildStartingState(catalog);
base = buildFlowerCoolerStructure(base, { clock: base.clock });
const entry = marketChannelsToolEntries.find((c) => c.tool.name === 'sell_direct');
const lot = { id: 'FL-NV', productId: 'cut_flowers', quantity: 100, unit: 'bunch', grade: 'florist_a', storageStructureId: 'flower_cooler',
  storageQuality: { cropId: 'cut_flowers', storedYearIndex: base.clock.yearIndex, storedDay: base.clock.day, handlingClass: 'ornamental',
    flowerQuality: { grade: 'florist_a', turgorPct: 90, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 } } };
for (const standing of [50, 100]) {
  const state = { ...base, inventory: [...base.inventory, lot], extendedSystems: { ...base.extendedSystems, marketSalePaths: { contracts: 0, counterpartyStanding: { florist_direct: standing } } } };
  const r = entry.tool.invoke(state, { channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-NV' }, { catalog });
  console.log('NOVALUE standing', standing, '-> price', r.data?.priceCentsPerUnit, 'revenue', r.data?.revenueCents);
}
PROBE
)"
```

Observed: `NOVALUE standing 50 -> price 709 revenue 7090`, `NOVALUE standing 100 -> price 738 revenue 7380`.

## What works

- `directPremiumPct` is `headline × clamp(standing,0,100)/100`, `directSalePriceCents` is the only caller, and `sell_direct` is its only caller - so the standing premium is live code on the florist sale (market-channels.ts:1192).
- Standing moves: an on-time direct sale writes `+2` into `marketSalePaths.counterpartyStanding[channelId]` (probe: 50 -> 52) and `recordBuyerSale` moves counterparty reputation. `getBuyerStanding` blends reputation with that delivery standing and clamps to 0..100.
- The apiary analog proves the intended shape works: honey sale folds `honeyGate.priceMultiplier` into the settled revenue (`registry-livestock-sales.ts:1229`), and hive sale prices `buyerStandingPriceMultiplier` directly (`bees.ts:2200`).

## What is broken for an AI agent

- **The positive florist premium is structurally unreachable in cash.** `sell_direct` passes `marketPriceCentsPerUnit = channelPrice` into `settledLotPriceCents`, which pays `min(bookValuePerUnit, gradeAdjustedMarketPriceCents)`. For a flower lot, `book = base × (1-d) × f` with `f <= 1` (whole-field `f <= 0.5`) and `quote = base × (1 + premium×standing/100) × (1-d)` with `premium >= 0`, so the minimum is always the book unless the market collapses below it. Probe A/B and C/D show the price is identical at standing 50 and 100. Only a negative-premium channel (`flower_cull`, -60%) can make the standing-scaled quote the binding price - and that channel is unreachable (stage 7).
- `settle_florist_demand` never reads standing: its unit price is `marketPriceForLot` with no channel premium and no counterparty score. Probe: revenue 3,250c at standing 50 and at standing 100.
- The combined grade-and-standing price is not observable before settlement: the `sell_direct` result publishes `priceCentsPerUnit`, `standing` and `nextStanding` but not the channel quote, and `get_market_channels` publishes the raw headline premium (`effectivePremiumPct`), not the standing-scaled one.

## Fix

- `market-sale-paths.ts#settledLotPriceCents`: for ornamental lots (or whenever the channel price is the engine authority), treat the booked lot value as cost basis (pass `bookValueIsCostBasisOnly` from `sell_direct` for flower lots) so the channel quote is payable; or re-book flower lots at the market quote rather than the reference price.
- `flower-enterprise.ts#settleFloristDemand`: pass `counterpartyScore: getBuyerStanding(state, 'florist_direct').score` and a bunch channel premium into `settledLotPriceCents`.
- `quotes.ts#get_market_channels`: add `standingScaledPremiumPct` and `standingScore` per channel.
