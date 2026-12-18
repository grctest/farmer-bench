# Stage 8 - Settlement and evidence

- Status: **dead/missing** end-to-end: settlement works when it is reached, but a 365-day flower run cannot reach it, and no full-year run was executed under the operator's compute constraint.
- Fixed seed: `--seed 1`; sale probe repeated with `runConfig.weatherSeed = '2'` (identical result). Demand cap at seed 1 = 249 bunches, seed 2 = 211 bunches (direction stable, quote differs).
- Observed ledger delta (dispatcher probe): 10 `florist_a` bunches at 325c/unit post `cash debit 3,250 / crop_sales credit 3,250` and `labor debit 600 / cash credit 600`; **cash +2,650c, inventory -10 bunches**, standing 50 -> 52. Standing 100 gives the same cash. The `settle_florist_demand` probe pays **+3,250c** for 10 bunches and downgrades the remaining **90** bunches to `cull`.
- Source symbols inspected: `market-channels.ts#sell_direct` (1258-1376), `markets.ts#sellSpotLot` (932-1119), `market-sale-paths.ts#settledLotPriceCents` (476-718), `flower-enterprise.ts#settleFloristDemand` (470-671), `#advanceFlowerEnterpriseNight` (980-1036), `labor-system.ts#runNightDomainPasses` (534), `agronomy.ts` Night storage decay (2194-2201), `crop-quality.ts#advanceStoredCropQuality` (1264-1308), `season/attempt.ts` attempt boundary (591, 794).

## Probe command

Second-seed sale probe with postings:

```sh
cd /workspace/farmer-bench && bun -e "$(cat <<'PROBE'
import { loadCatalogBundle } from './src/farmbench/catalog/loader.ts';
import { buildStartingState } from './src/farmbench/engine/scenario.ts';
import { buildFlowerCoolerStructure } from './src/farmbench/engine/infrastructure-assets.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
import { floristDemandCapBunches } from './src/farmbench/engine/flower-enterprise.ts';
const catalog = await loadCatalogBundle();
let base = buildStartingState(catalog);
base = buildFlowerCoolerStructure(base, { clock: base.clock });
const mkLot = (id) => ({ id, productId: 'cut_flowers', quantity: 100, unit: 'bunch', grade: 'florist_a', valueCents: 32500, storageStructureId: 'flower_cooler',
  storageQuality: { cropId: 'cut_flowers', storedYearIndex: base.clock.yearIndex, storedDay: base.clock.day, handlingClass: 'ornamental',
    flowerQuality: { grade: 'florist_a', turgorPct: 90, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 } } });
for (const seed of ['1','2']) {
  console.log('seed', seed, 'demandCap', floristDemandCapBunches({ ...base, runConfig: { ...(base.runConfig ?? {}), weatherSeed: seed } }, 'cut_flowers', 0));
  let state = { ...base, runConfig: { ...(base.runConfig ?? {}), weatherSeed: seed }, inventory: [...base.inventory, mkLot('FL-S-'+seed)] };
  state = { ...state, extendedSystems: { ...state.extendedSystems, marketSalePaths: { contracts: 0, counterpartyStanding: { florist_direct: 100 } } } };
  const session = createSession({ state, catalog });
  const cash0 = session.run.state.finance.cashCents;
  const env = await invokeTool(session, 'sell_direct', { channel:'florist_direct', crop:'cut_flowers', quantity:10, lotId:'FL-S-'+seed });
  console.log(JSON.stringify({ seed, code: env.code, price: env.data?.priceCentsPerUnit, cashDelta: session.run.state.finance.cashCents - cash0,
    postings: session.run.state.ledger.postings.slice(-2).map((p) => p.entries.map((e) => e.accountId + ':' + e.direction + ':' + e.amountCents)) }));
}
PROBE
)"
```

Observed: `seed 1 demandCap 249`, `seed 2 demandCap 211`; both sales `price 325`, `cashDelta 2650`, postings `[["cash:debit:3250","crop_sales:credit:3250"],["labor:debit:600","cash:credit:600"]]`.

Demand settlement probe:

```sh
cd /workspace/farmer-bench && bun -e "$(cat <<'PROBE'
import { loadCatalogBundle } from './src/farmbench/catalog/loader.ts';
import { buildStartingState } from './src/farmbench/engine/scenario.ts';
import { buildFlowerCoolerStructure } from './src/farmbench/engine/infrastructure-assets.ts';
import { createSession, invokeTool } from './src/farmbench/runner/dispatcher.ts';
const catalog = await loadCatalogBundle();
let base = buildStartingState(catalog);
base = buildFlowerCoolerStructure(base, { clock: base.clock });
const lot = { id: 'FL-D', productId: 'cut_flowers', quantity: 100, unit: 'bunch', grade: 'florist_a', valueCents: 32500, storageStructureId: 'flower_cooler',
  storageQuality: { cropId: 'cut_flowers', storedYearIndex: base.clock.yearIndex, storedDay: base.clock.day, handlingClass: 'ornamental',
    flowerQuality: { grade: 'florist_a', turgorPct: 90, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 } } };
for (const standing of [50, 100]) {
  const state = { ...base, inventory: [...base.inventory, lot], extendedSystems: { ...base.extendedSystems, marketSalePaths: { contracts: 0, counterpartyStanding: { florist_direct: standing } } } };
  const session = createSession({ state, catalog });
  const cash0 = session.run.state.finance.cashCents;
  const env = await invokeTool(session, 'settle_florist_demand', { cropId: 'cut_flowers', quantity: 10 });
  console.log(JSON.stringify({ standing, code: env.code, revenue: env.data?.revenueCents, culled: env.data?.culledBunches,
    cashDelta: session.run.state.finance.cashCents - cash0, leftover: session.run.state.inventory.find((l) => l.id === 'FL-D')?.quantity,
    leftoverGrade: session.run.state.inventory.find((l) => l.id === 'FL-D')?.grade }));
}
PROBE
)"
```

Observed: both rows `revenue 3250, culled 90, cashDelta 3250, leftover 90, leftoverGrade "cull"`.

## What works

- When a sale is reached, settlement is real and double-entry: cash and `crop_sales` post for the gross, labour posts separately, inventory is debited by the sold bunches, and the response reports `priceCentsPerUnit`, `grade`, `standing`, `nextStanding`, `revenueCents` and `counterKey`.
- The sale reads the same persisted grade and volume unit that the Night decay writes; storage decay is Night-only in the agronomy pass (`completedClock.phase === 'night'`), and the demand notices run in the shared Night domain pass, so the sale and the drivers share one clock.
- Standing is persisted and moves on delivery outcome (+2 on time in the probe), and the demand headroom is seed-derived and stable per crop-year.

## What is broken for an AI agent

- **No 365-day flower run can complete.** The first whole-field harvest mints an `FL-` lot; the next observation build throws `NON_BUSHEL_LOT` (stage 1), and the attempt ends as a non-rankable harness failure before any settlement. There is no fixed-seed full-year evidence to collect because the loop cannot survive its own harvest.
- Even short of that, the cash effect of a bunch sale is the lot's book value, not the market or channel quote: standing 50 vs 100 is identical, and `settle_florist_demand` ignores standing and converts all unsold bunches of a partially sold lot to `cull` (which then has no buyer).
- No receivable/NAV path is involved: direct and demand flower sales settle to cash only; a failed sale leaves state unchanged (the handler returns the pre-call state).

## Fix

- First close the stage-1 observation crash and the stage-4 book-value cap; then the loop can be re-probed for a full year with `--seed 1`.
- `flower-enterprise.ts#settleFloristDemand`: do not mark leftovers `cull` when the request was partial; sell at the standing-adjusted bunch quote.
- Add a fixed-seed flower regression probe to `scripts/bench` (or the reference-year driver) that harvests one cut, sells one bunch, and asserts cash + inventory - so this lens has runtime evidence that does not depend on the forbidden unit-test suite.
