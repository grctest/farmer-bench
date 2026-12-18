# Stage 1 - Orientation

- Status: **dead/missing** (the observation surface that orients the agent throws on whole-field flower lots).
- Fixed seed: `--seed 1` (the probe draws no RNG; the demand-cap read was separately repeated with `runConfig.weatherSeed = '1'` and `'2'`).
- Observed ledger delta: **none** - `buildObservation` throws before any settlement, so cash, receivables, NAV and standing are untouched; the attempt is the only casualty.
- Source symbols inspected: `observe.ts#buildObservation` (4013), `observe-views.ts#buildObservationTail` (4896), `observe-views.ts#buildSalesObservationSlices` (1248, quote call at 1315), `markets.ts#spotQuoteForLot` (843, bushel refusal 858-861), `market-sale-paths.ts#bushelOnlyLotBlock` (287), `observe-views-slices.ts` flower row (262-277), `quotes.ts#get_quality_schedule` (368-422), `quotes.ts#get_market_channels` (280-365), `market-channels.ts#get_market_standing` (439-461), `flower-enterprise.ts#flowerEnterpriseObservation` (927-968).

## Probe command

```sh
cd /workspace/farmer-bench && bun -e "$(cat <<'PROBE'
import { loadCatalogBundle } from './src/farmbench/catalog/loader.ts';
import { buildStartingState } from './src/farmbench/engine/scenario.ts';
import { buildFlowerCoolerStructure } from './src/farmbench/engine/infrastructure-assets.ts';
import { buildObservation } from './src/farmbench/engine/observe.ts';
const catalog = await loadCatalogBundle();
let base = buildStartingState(catalog);
base = buildFlowerCoolerStructure(base, { clock: base.clock });
const mk = (id) => ({ id, productId: 'cut_flowers', quantity: 100, unit: 'bunch', grade: 'florist_a', valueCents: 32500, storageStructureId: 'flower_cooler',
  storageQuality: { cropId: 'cut_flowers', storedYearIndex: base.clock.yearIndex, storedDay: base.clock.day, handlingClass: 'ornamental',
    flowerQuality: { grade: 'florist_a', turgorPct: 90, stemLengthCm: 55, bloomCount: 5, damagePct: 5, initialVaseLifeDays: 7, remainingVaseLifeDays: 7 } } });
for (const id of ['FL-WO-0001', 'L-F001-Z01-cut_flowers-Y0-cut1']) {
  try { buildObservation({ ...base, inventory: [...base.inventory, mk(id)] }); console.log(id, '-> observation OK'); }
  catch (e) { console.log(id, '-> THREW', e?.constructor?.name, e?.message); }
}
const short = { ...base, inventory: [...base.inventory.slice(0,3), mk('L-F001-Z01-cut_flowers-Y0-cut1')] };
try { buildObservation(short); console.log('zoned with 3 opening lots -> observation OK'); }
catch (e) { console.log('zoned with 3 opening lots -> THREW', e?.constructor?.name, e?.message); }
PROBE
)"
```

Observed output:

```
FL-WO-0001 -> THREW ToolInputError NON_BUSHEL_LOT: cut_flowers is a bunch lot; bushel-only outlets cannot settle bunches
L-F001-Z01-cut_flowers-Y0-cut1 -> observation OK
zoned with 3 opening lots -> THREW ToolInputError NON_BUSHEL_LOT: cut_flowers is a bunch lot; bushel-only outlets cannot settle bunches
```

## What works

- `get_inventory` returns the raw lots (grade included), and `get_quality_schedule` publishes every `GRADE_DISCOUNTS` row, including `florist_a 0 / florist_b 0.08 / florist_c 0.22 / cull 0.65`, plus `canonicalGradeDiscounts`.
- `get_market_channels` publishes the catalog channel terms (premium %, capacity, labour minutes, accepted grades) with live sold/remaining capacity.
- `get_flower_enterprise_budget` / the `flowerEnterprise` observation field publish the grade ladder, cull share and demand headroom once a flower lot exists.
- `get_market_standing` publishes the persisted `counterpartyStanding` map and direct-sales counters.

## What is broken for an AI agent

- **The observation cannot carry a whole-field flower lot.** `buildSalesObservationSlices` takes the first four saleable lots by id and calls `spotQuoteForLot(state, lot.id)` with the default elevator buyer and `allowOrnamental = false`. A whole-field cut mints a lot with the `FL-` prefix, which sorts ahead of the opening `L-00x` lots, so `spotQuoteForLot` throws `NON_BUSHEL_LOT` through `bushelOnlyLotBlock`. `buildObservation` has no try/catch, so `get_observation` rejects and `buildDayPrompt` (which calls `cachedObservation`) throws out of `runProviderDay`, ending the attempt as a non-rankable `harness_error`.
- Zoned lots (`L-<field>-<zone>-...`) only escape because they sort after the four opening lots; the third probe shows they throw too once one opening lot is gone.
- If the row ever rendered, it would quote a bunch with the **elevator's** standing multiplier and the flower grade as if it were a grain grade - the buyer that can actually settle a bunch is `florist_direct`, not `elevator`.
- Buyer standing for `florist_direct` is not published before a sale: `get_market_channels` reports only the raw headline premium (`effectivePremiumPct`, line 346), and `get_market_standing` only echoes the persisted map, which has no florist entry until the first sale writes one.

## Fix

- `observe-views.ts#buildSalesObservationSlices`: skip `isFlowerLot(lot)` lots (or route them through a bunch-aware quote with `allowOrnamental: true` and the direct-channel standing) before calling `spotQuoteForLot`; never let one lot kind abort the whole observation. Add a flower saleable-lot row using `persistedFlowerSaleGrade` and `getBuyerStanding(state, 'florist_direct')`.
- `markets.ts#spotQuoteForLot`: for ornamental lots, either return a typed `NON_BUSHEL_LOT` quote record instead of throwing, or require callers to pass `allowOrnamental` explicitly; the observation path must not be able to throw.
- `quotes.ts#get_market_channels`: publish the standing-scaled direct premium (`directPremiumPct`) and the resolved standing score per channel so the combined price is observable before settlement.
- `observe-views-slices.ts`: use `persistedFlowerSaleGrade` (not `flowerQuality.grade ?? lot.grade`) so the read agrees with settlement.
