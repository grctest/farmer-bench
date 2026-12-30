# 06 — Sale and grade

## Scope

Graded honey lots settling to cash through `buyerChannelGate`; does storage quality change realized price?

## What is exposed today

- Harvest mints a honey lot with `grade: lotGrade`, `valueCents = floor(honeyKg * lbPerKg) * catalog base price * lotGradeMultiplier`, where `lotGradeMultiplier = min(gradeMultiplier(worst hive grade), ...storage priceMultipliers)` ([registry-apiary-harvest.ts:228-246](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)).
- `sell_product` normalizes to `sellLivestockProduct` ([markets.ts:1535](../../../src/farmbench/tools/registry/markets.ts); direct channel also delegates at [market-channels.ts:1119](../../../src/farmbench/tools/registry/market-channels.ts)).
- `sellLivestockProduct` applies the lot's declared grade to `settledLotPriceCents` (the engine quote is authoritative; caller price/grade is rejected), runs a residue test for `honey_extracted`, and applies the honey-specific buyer gate: worst band across apiary entries plus the derived state band; `suspended` blocks outright, otherwise each band caps the lot and adds its premium ([registry-livestock-sales.ts:1210-1275](../../../src/farmbench/tools/livestock/registry-livestock-sales.ts)).
- `buyerChannelGate` ([apiary-quality.ts:1082](../../../src/farmbench/engine/apiary-quality.ts)) returns `BUYER_SUSPENDED`/`BUYER_CHANNEL_CAP`/`BUYER_OK` with `saleableLb` and a standing multiplier.

## What works

- Storage quality changes the minted lot grade and value and the settled price. Runtime probes with a 30 kg hive and the same 66 lb lot:
  - cool/dry storage → grade `A`, `valueCents: 33000` (500 c/lb);
  - warm/humid storage (35 °C / 85 % / 30 d) → grade `processing`, `valueCents: 13200` (200 c/lb).
  Once a lot had traceability, `sellLivestockProduct` settled 44 lb of processing honey at `priceCentsPerUnit: 200`, `revenueCents: 8800`, `honeyGradeMultiplier: 0.4`, with a passing residue test.
- `buyerChannelGate` is real: suspended standing blocks the sale, channel capacity caps size, and a residue violation suspends the band.
- The harvest path rejects caller moisture/purity/temp/humidity/days/price overrides as `ignoredArgs`.

## What is broken or missing for an agent

1. **HIGH — Every harvested honey lot is untraceable, so no honey sale settles.** `harvestApiaryHoney` mints the lot with `id`, `productId`, `quantity`, `unit`, `valueCents`, `grade` and hold/oversupply fields, but never sets `origin`/`harvestReport` ([registry-apiary-harvest.ts:353-374](../../../src/farmbench/tools/livestock/registry-apiary-harvest.ts)). The sale path then checks `untraceableLots = lots.filter(lot => !traceabilityComplete(lot))` and returns `TRACEABILITY_INCOMPLETE` for `residueTestRequired('honey_extracted')` ([registry-livestock-sales.ts:846-861](../../../src/farmbench/tools/livestock/registry-livestock-sales.ts); `traceabilityComplete` requires `origin`/`seedLot`/`harvestReport` at [food-safety.ts:463](../../../src/farmbench/engine/food-safety.ts)). Runtime probe: after harvesting, `sellLivestockProduct` returned `TRACEABILITY_INCOMPLETE`; manually adding an `origin` made the same sale settle `OK`. A dispatcher-level probe (`createRun` → establish → inject 30 kg → two `end_phase` calls → `manage_bees harvest` → `sell_product`) confirmed the public `sell_product` tool also returns `TRACEABILITY_INCOMPLETE` (`lotIds: ["HNY-0-1-evening-5"]`). The existing tests hide this by wrapping harvested lots in a `traceableHoneyLots` helper ([tests/unit/engine/apiary-hive-management.test.ts:62](../../../tests/unit/engine/apiary-hive-management.test.ts)).
2. **Sale grade can diverge from the lot grade.** `honeyStateGrade` at sale ([registry-livestock-sales.ts:238](../../../src/farmbench/tools/livestock/registry-livestock-sales.ts)) derives from hive state and `entry.honeyGrade`, not from the lot's storage-merged grade. Because the sale takes the worst of the lot's declared grade and the state grade, a stale/refresh state can downgrade a correctly graded lot (or mask a stale storage state). It should read the lot's own settled `grade`.
3. **`honeyTradeBlocked` is farm-global.** Any colony's withdrawal/residue blocks every honey sale (see [05-residue-holds.md](05-residue-holds.md)).
4. **Buyer channel cap for fresh sellers is tight.** A new seller sits on `watch` (100 lb channel cap), so a 66 lb lot clears but larger lots need multiple days/plan; the sale returns `BUYER_CHANNEL_CAP` with `saleableLb` rather than splitting automatically. This is intentional but the agent must know to batch.

## Fixes

- **H-1 fix:** in `harvestApiaryHoney`, stamp the lot origin when minting: `origin: { herdId: entry.colony.id, day: state.clock.day, yearIndex: state.clock.yearIndex }` (or `sourceHerdId`), using the colony that produced the lot. If multiple colonies are harvested into one lot, store the first/owner colony as the lineage anchor or split lots per colony, and verify `traceabilityComplete` is true before returning. Add a regression test that harvests and then sells without any test-only traceability patch.
- Make the sale grade read the lot's persisted `grade` directly (already the lot's storage-merged grade) and only fall back to `honeyStateGrade` when the lot has no grade.
- Scope the honey trade block to the lot's source colony (see 05).

## Evidence

- `source-verified`: harvest grading/minting, sale grade resolution, buyer gate, traceability check.
- `runtime-probed` (seed 1): harvested lot properties (no origin); `TRACEABILITY_INCOMPLETE` on sale; manual-origin sale `OK` at 200 c/lb; grade/value differences by stored climate.
- Lat references: [lat.md/enterprise-economics.md](../../../lat.md/enterprise-economics.md) ("Apiary quality", "Chains and sale paths"), [lat.md/compliance-trade.md](../../../lat.md/compliance-trade.md).

