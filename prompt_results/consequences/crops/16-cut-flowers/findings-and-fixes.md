# Findings and fixes — cut flowers

Severity follows the shared consequence contract: Critical (state corruption, crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material valuation failure), Medium (partial mechanic, hidden state, material friction), Low (localized drift). All findings are source-verified; no runtime probe was run.

## F-CF-01 — High — Florist settlement ignores the persisted grade ladder

`settleFloristDemand` prices every non-cull bunch at `marketPriceForLot`, which keys only on product id and unit. The `GRADE_DISCOUNTS` ladder is applied at harvest value and in `market-sale-paths.ts#settledLotPriceCents`, but never to florist cash. A `florist_a` lot and a `florist_c` lot realise identical revenue per bunch, so careful water/N/pollination/cut-timing work cannot earn a premium at the primary outlet.

- Exact file/symbol: `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand:256`; bypassed table `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; canonical pricer `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.
- Caller chain: `tools/registry/diversification.ts#settle_florist_demand` → `engine/flower-enterprise.ts#settleFloristDemand` → `engine/markets.ts#marketPriceForLot` → cash/crop_sales ledger pair.
- Persisted before/after: before, a graded `florist_a` and a decayed `florist_c` lot exist with different `lot.grade`/`storageQuality.flowerQuality.grade`; after settlement, cash increases by the same `soldBunches * unitPriceCents` for either grade.
- Ledger/NAV effect: revenue is overstated for c-grade bunches and understated for a-grade bunches relative to the published grade table; NAV inherits the mispriced cash.
- Evidence class: source-verified.
- Fix: replace the `marketPriceForLot` call with `settledLotPriceCents({ cropId, grade: effectiveGrade, marketPriceCentsPerUnit, basePriceCentsPerUnit, quantity })` using the same `isCull` grade source at `:247`, and keep caller price/headroom keys in `ignoredArgs`.
- Positive regression: seed 1, mint one `florist_a` and one `florist_c` lot of equal bunches, settle each within cap; assert `revenueCents(a) > revenueCents(c)` and that both equal `bunches * (1 - GRADE_DISCOUNTS[grade]) * quote` rounded once.
- Negative regression: present a `cull` lot with a caller `grade: 'florist_a'`; assert `UNKNOWN_ID`/`NO_INVENTORY` or exclusion of cull and zero revenue, and no cash posting for cull.

## F-CF-02 — High — Partial florist settlement destroys the quality of unsold bunches

When a request is smaller than the on-hand bunches of a lot, leftover bunches are relabelled `cull` with `damagePct: 100`, zero vase life and a synthetic `florist_c` fallback snapshot. This is a value-destroying state mutation caused by a sale, not by decay, and it lets a caller convert good inventory to cull by requesting a small quantity.

- Exact file/symbol: `src/farmbench/engine/flower-enterprise.ts#settleFloristDemand:266`.
- Caller chain: `tools/registry/diversification.ts#settle_florist_demand` → `settleFloristDemand` → inventory `flatMap` rewrite.
- Persisted before/after: before, a 500-bunch `florist_a` lot; after a 100-bunch request, 100 bunches are sold and 400 remain as `grade: 'cull'`, `damagePct: 100`, `remainingVaseLifeDays: 0`.
- Ledger/NAV effect: 400 bunches lose sale value with no cash, decay event or cooler failure to justify it; NAV lot value drops.
- Evidence class: source-verified.
- Fix: keep the leftover lot at its original grade and `flowerQuality` snapshot, decrement quantity only, and count `culledBunches` solely from lots that were already cull at `:247`.
- Positive regression: settle 100 of 500 `florist_a` bunches; assert the remaining lot keeps `florist_a` grade and original vase life and that `culledBunches` is 0.
- Negative regression: settle an actual `cull` lot; assert it stays in inventory unsold and contributes to `culledBunches` without cash.

## F-CF-03 — Medium — Harvested flower lots bypass cooler occupancy accounting

`applyFlowerHarvestCompletion` stamps cooler setpoints from `flowerCoolingGate` onto `storageQuality` but mints the lot without `storageStructureId`. `flowerCoolerLoadBunches` counts only lots carrying that id, so freshly cut bunches never consume the 2,400-bunch cooler capacity and contention cannot force a later lot into `no_cooler`.

- Exact file/symbol: `src/farmbench/engine/crop-completion.ts:1336` and `src/farmbench/engine/harvest.ts#harvestToInventory:616`; counter `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerLoadBunches:298`.
- Caller chain: harvest work order completion → `harvestToInventory` → inventory lot → Night `advanceStoredCropQuality` and `holdFlowers` capacity gate.
- Persisted before/after: before, no flower lot; after a cut, a lot has `holdingTempC: 3.5`/`holdingRhPct: 92.5` but `storageStructureId` absent, so cooler load stays 0.
- Ledger/NAV effect: no double energy is posted, but capacity-based refusal is bypassed and the setpoints are applied without a linked asset (see F-CF-09).
- Evidence class: source-verified.
- Fix: set `storageStructureId: cooling.structureId` on the harvested lot in `applyFlowerHarvestCompletion` (extend `harvestToInventory` input if needed) so load, spoilage factor and Night holding mode all read the live cooler.
- Positive regression: cut two lots whose total exceeds 2,400 bunches; assert the second `hold_flowers` returns `COOLER_FULL` with real held/remaining counts.
- Negative regression: fail or remove the cooler before a cut; assert `COOLING_REQUIRED` and that the order is queued with the stand intact and no lot minted.

## F-CF-04 — Medium — `cut_flowers` missing from the Sclerotinia rotation host group

`ROTATION_PATHOGEN_HOST_GROUPS` lists `sunflower`, `dry_bean` and `sunflower_flowers` under `sclerotinia` but not `cut_flowers`. Rotation pressure from a diseased predecessor therefore stays same-crop-only for cut flowers, so a real cross-entity disease consequence cannot occur through this seam.

- Exact file/symbol: `src/farmbench/engine/crop-quality.ts#ROTATION_PATHOGEN_HOST_GROUPS:1374`, consumer `#rotationPathogenPressure:1434`.
- Caller chain: field history → `rotationPathogenPressure` → harvest quality overlay → `flowerHarvestGrade`.
- Persisted before/after: before and after a `sunflower` predecessor, a `cut_flowers` successor sees the same host-group pressure because the lookup returns undefined and falls back to same-crop.
- Ledger/NAV effect: none directly; the missing penalty lets a diseased rotation carry no grade cost.
- Evidence class: source-verified.
- Fix: add `cut_flowers: 'sclerotinia'` to the host group only with a sourced host-range decision, and add it to `ROTATION_INTERVAL_YEARS` if a multi-year interval is intended; do not invent the interval silently.
- Positive regression: rotate `sunflower` → `cut_flowers`; assert `rotationPathogenPressure` returns the shared-group pressure and the successor grade is lower at equal stand quality.
- Negative regression: rotate `corn` → `cut_flowers`; assert group pressure is absent and the grade is unchanged.

## F-CF-05 — Medium — No frost or winter-injury state for flowers

`FROST_CROP_HARDINESS_C` has no `cut_flowers` or `sunflower_flowers` key, and the flower quality snapshot takes `frostDamagePct` only as an input with no persisted producer. A frost exposure of a flowering stand cannot produce a state-derived injury stamp, so no frost consequence, alert, or recovery exists.

- Exact file/symbol: `src/farmbench/engine/water-rights.ts#FROST_CROP_HARDINESS_C:865`; consumer seam `src/farmbench/engine/flower-quality.ts#FlowerQualityInput.frostDamagePct`.
- Caller chain: weather frost → hardiness lookup → stand/lot frost damage → grade. The middle link is missing.
- Persisted before/after: no persisted flower frost-injury field before or after a freeze; grade depends only on other stress terms.
- Ledger/NAV effect: no frost loss is booked, overstating NAV after a freeze.
- Evidence class: source-verified gap.
- Fix: publish a sourced per-flower hardiness value, persist a frost-injury stamp on the stand, and feed it into `flowerHarvestGrade`/`evaluateFlowerQuality`; until sourced, report the gap rather than inventing a threshold.
- Positive regression: expose a flowering stand to a freeze below the published hardiness; assert a persisted injury stamp and a lower grade with an actionable notice.
- Negative regression: a night above hardiness leaves no injury stamp and no grade penalty.

## F-CF-06 — Low — Cut counter renewal is a boundary reset that must be disclosed as such

`advanceFieldCrop` refreshes `cutsThisYear` at the day-365 night boundary via `flowerCutCycleForYear`. This is an intended annual allowance renewal for a surviving stand, not a healing of quality or failed-stand state, but it means "cut counter persists unchanged at rollover" is false.

- Exact file/symbol: `src/farmbench/engine/crop-completion.ts#advanceFieldCrop:1665`, `src/farmbench/engine/phenology.ts#flowerCutCycleForYear:304`.
- Caller chain: Night phase → `advanceFieldCrop` → normalized `flowerCutting`.
- Persisted before/after: before, `cutsThisYear: 4`; after day-365 night, `cutsThisYear: 0` and `cycleStartYearIndex` advanced.
- Ledger/NAV effect: none; only the annual allowance changes.
- Evidence class: source-verified.
- Fix: surface `cycleStartYearIndex` and the renewal in `get_field_status` so an agent does not mistake it for silent data loss.
- Positive regression: at day 365 with a surviving stand, assert the renewal and unchanged grade/cull/demand history.
- Negative regression: at day 364, assert no renewal and a fourth cut still refused.

## F-CF-07 — Medium — `COOLER_FULL` names an unresolvable enabling tool

`flowerCoolerCapacityGate` refuses an over-capacity hold with `enablingTool: 'sell_product'`. On a flower-only farm `sell_product` is hidden by the livestock domain filter, so the agent cannot follow the advertised recovery action.

- Exact file/symbol: `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate:424`.
- Caller chain: `holdFlowers` → capacity gate → refusal data → prompt/tool slice.
- Persisted before/after: no mutation on refusal; data carries an enabling tool that is not in `availableToolsForState`.
- Ledger/NAV effect: none directly; blocks correct recovery and can strand bunches warm.
- Evidence class: source-verified.
- Fix: change the enabling tool to a flower-reachable action such as `settle_florist_demand` or `get_storage_status`, and echo the real remaining-bunch number.
- Positive regression: fill the cooler, call `hold_flowers`, assert the refusal names an advertised, in-phase tool and the correct `remainingBunches`.
- Negative regression: free capacity, assert the same call succeeds and stamps the cooler id.

## F-CF-08 — Medium — No paid regrade or re-cool path for a decayed lot

`holdFlowers` stamps setpoints and `storageStructureId` but never touches `flowerQuality`; `advanceFlowerQuality` only lowers valve life and raises damage. The prompt's P3 recovery of "build/repair cooler and regrade held lots" is only half implemented: re-cooling slows future decay, but no paid action can improve an already-decayed grade, which is correct anti-laundering behavior but leaves no priced recovery outcome to observe.

- Exact file/symbol: `src/farmbench/tools/registry/storage.ts#holdFlowers:1164`, `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality`.
- Caller chain: `manage_storage action=hold_flowers` → inventory patch; Night decay → grade.
- Persisted before/after: a `florist_c` lot stays `florist_c` after re-hold; vase life unchanged.
- Ledger/NAV effect: cooler cost is charged, but no grade or NAV recovery is realised.
- Evidence class: source-verified.
- Fix: either document re-hold as prevention-only in the tool description and budget, or add an explicit paid regrade helper that recomputes from persisted stand health and never raises grade above the original harvest snapshot.
- Positive regression: re-hold a fresh `florist_a` lot; assert future decay slows and cost posts once.
- Negative regression: attempt to regrade a `cull` lot through any tool; assert grade stays cull and no cash posts.

## F-CF-09 — Low — Stale cooler setpoints can survive a lost cooler link

`advanceFlowerQuality` infers `mode: 'cooler'` from the mere presence of numeric `holdingTemperatureC`/`holdingRhPct`, not from a live structure. `advanceStoredCropQuality` passes those fields when the lot has no linked structure, so a previously chilled lot can keep slow cooler-mode decay after its cooler is gone.

- Exact file/symbol: `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality:160`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality:1088`.
- Caller chain: Night stored-lot pass → `advanceFlowerQuality` → grade/vase life.
- Persisted before/after: lot keeps `holdingTempC: 3.5` from an earlier hold after `storageStructureId` is cleared; decay stays at 3.5 °C rather than `NO_COOLER_TEMPERATURE_C = 24`.
- Ledger/NAV effect: overstates vase life and lot value after cooler loss.
- Evidence class: source-verified.
- Fix: pass `holdingMode: 'no_cooler'` from `advanceStoredCropQuality` whenever `linkedCooler` is undefined, regardless of stamped setpoints, and clear setpoints on cooler removal.
- Positive regression: remove a cooler then advance one night; assert `NO_COOLER_TEMPERATURE_C`/`NO_COOLER_RH_PCT` decay applies and grade drops faster.
- Negative regression: with a live cooler, assert the cooler setpoints and spoilage factor still apply.

## Verified as current (not findings)

- `FLOWER_CROP_IDS` is exactly `['cut_flowers','sunflower_flowers']`, both in `CROP_IDS`, with `stand_life_years: 1` (`catalog/schemas.ts`, `catalog/data/crops/cut_flowers.json`).
- Cut windows, 650 °C·d per cut, 45,000 seeds/ac, 130 lb N/ac and four cuts are sourced from `cut_flowers.json` and gated by `flowerCutWindowAllows`/`flowerHarvestReady`.
- Grade naming, stems per bunch (10) and net weight (0.8 lb) are consistent across `flower-contract.ts` and the handling catalog.
- `buildFlowerCoolerStructure` posts once and rejects duplicate ids; `flowerCoolingGate` blocks a missing or failed cooler before harvest completion and direct sale.
- `holdFlowers` ignores caller grade, price and setpoint keys and refuses non-ornamental or non-bunch lots with `NON_ORNAMENTAL_LOT`.
- Florist demand cap is seed-derived (120–480 bunches) and one settlement per crop/year/day is enforced by the persisted `onceKey`; caller headroom/price keys are ignored.
- Night decay is monotone with explicit clamps (temperature `[0,3]`, humidity `[0,2]`, spoilage `[1,2]`, storage loss ≤ 0.05) and integer bunch rounding.
- No bushel, test-weight, futures, elevator, drying or insurance path accepts a flower lot; `isFlowerLot`/`isFlowerCropId` gates are live in market and insurance paths.
