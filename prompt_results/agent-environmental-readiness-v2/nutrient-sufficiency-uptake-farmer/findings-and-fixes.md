# Findings and fixes — nutrient-sufficiency uptake farmer

Severity-ranked. Each finding names the exact file/symbol and a concrete fix.
Grounding: static read only (see `verification.md`).

Tally: **Critical 0 · High 1 · Medium 3 · Low 4 · Info 1** (9 findings after the
enhancement pass; original tally was High 1 · Medium 3 · Low 3 · Info 1).

---

## N-01 (High -> High, symbol corrected) · Organic-matter mineralization credited without a pool debit

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts` lines 753-758 (`mineralizedN`)
  feeding `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick` lines 140-143.
  The originally cited
  `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell`
  (lines 365-377) still contains the same arithmetic but is no longer reached from
  the grid tick - it has no caller outside its own module.
- **Correction (enhancement pass):** the "reached from the grid tick" claim is
  stale. The live grid tick calls `nutrientCellTick` (`grid-tick.ts:740`), which
  adds `mineralizedN` to `nitrogenKgHa` for uptake (`kernels.ts:140-143`) without
  debiting `organicMatterPct` or any organic-N pool; the raster organic matter is
  read-only in the tick. The defect is the same, at a different owner.
- **What:** `mineralized = max(0, organicMatterPct - 3) * 0.125` is added to
  `available` for nitrogen uptake, but the subsequent `applyNutrientFlux` only
  removes from mineral pools. `activeOrganicNitrogenKgHa` is never debited, so
  nitrogen is created from nothing every tick.
- **Why it matters:** mass balance is violated on zoned/grid runs; sufficiency
  is inflated by a free N source, so the agent's fertilizer decisions are
  mispriced.
- **Fix:** before `available`, do
  `const mineralized = ...; soil = { ...soil, activeOrganicNitrogenKgHa: soil.activeOrganicNitrogenKgHa - mineralized }`
  or route the credit through `updateSoilWithFlux`'s `nitrogenProcessLedger`
  (`src/farmbench/engine/soil.ts#postNitrogenProcessFlux`) so
  `assertNutrientMassBalance` reconciles it.
- **Improved fix:** apply it where the defect now lives: in
  `updateDirtyChunks` (`grid-tick.ts:738-765`) debit
  `layers.organicMatterPct[cellIndex]` (or an organic-N layer) by the
  `mineralizedN` credited, and feed the credit through the same
  `postNitrogenProcessFlux` ledger the scalar path uses. Regression scenarios:
  (positive) a tick with OM 4% increases mineral N by exactly 0.125 kg/ha and
  decreases organic N by the same amount; (negative) OM 3% leaves both pools
  unchanged, and a no-crop field still mineralizes at the documented rate.
- **Test:** extend a spatial nutrient unit test to assert the active-organic
  pool decreases by exactly `mineralized`.

## N-02 · Medium · Spatial fertilizer application drops nitrogen retention

- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts` line ~519
  (`fertilizerNutrientApplication(productId, rateLbPerAcre, 1)`).
- **What:** no retention argument, so fall-applied / unincorporated urea gets
  full credit in zoned fields, while the scalar path applies
  `nitrogenRetentionForApplication` in
  `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion`
  (lines 517-529).
- **Fix:** pass `nitrogenRetentionForApplication(...)` (or the persisted
  retention factor) into the third/fourth arguments, or call the same completion
  handler for cells.
- **Test:** same field, same order, scalar vs zoned → equal retained N.

Re-verified: `applyFertilizerToZones` (`spatial-nutrients-spray-health.ts:523-583`) is the only caller of `fertilizerZoneApplication` (line 519) and is invoked from `crop-zone-commit.ts:699` without `nitrogenEfficacy`, so no retention is threaded on this path (source-verified). The scalar path still applies `nitrogenRetentionForApplication` at `crop-operations.ts:517-528`.

## N-03 (Medium -> Low) · Mixed sufficiency semantics between N and P/K

- **Where:** `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`
  lines 258-264; `src/farmbench/engine/soil.ts#nutrientSufficiency`.
- **What:** N uses `nitrogenStressFactor`, P/K use `nutrientSufficiency`. They
  agree for positive demand but diverge at `demand == 0` and are separate
  identities feeding the same Liebig `min`.
- **Correction (enhancement pass):** the divergence claim is wrong today. The N
  branch is guarded by `potential > 0` (`crop-nutrients.ts:261-264`), so at
  `demand == 0` N also falls through to `nutrientSufficiency`, which returns 1
  (`soil.ts:807`). `nitrogenStressFactor` (`yield.ts:102-109`) is exactly a
  0..1 clamp of the same ratio, so the two identities are numerically identical
  for every input. Re-graded Medium -> Low: the remaining issue is duplicated
  identity/maintenance drift, not a behavioural defect.
- **Fix:** use one function for all three (the N branch can stay a named wrapper
  that delegates to `nutrientSufficiency`) and document the zero-demand
  convention once.
- **Test:** table test asserting all three nutrients agree on `demand == 0`.

## N-04 · Medium · Burn factors can cancel fertilization gains, thresholds far from the code

Re-verified: `burnFactorsForSoil` is defined at `spatial-nutrients-spray-health.ts:254-301` and consumed by `crop-nutrients.ts:287-294` and `spatial/kernels.ts:155-162`; `get_nutrient_status` (`observability.ts:2590-2618`) publishes no burn headroom (source-verified).

- **Where:** `src/farmbench/engine/crop-nutrients.ts` line ~287
  (`burnFactorsForSoil`), defined in
  `src/farmbench/engine/spatial-nutrients-spray-health.ts`.
- **What:** over-applying to raise sufficiency can trip salt/burn penalties that
  lower `nutrientQuality`; the agent has no read exposing the burn margin, and
  the thresholds live in a different module from the sufficiency loop.
- **Fix:** expose the burn headroom in the field-status nutrient profile and
  move the burn constants next to `nutrientUptakeProfile`.
- **Test:** rate sweep asserting `nutrientQuality` is unimodal with a visible
  optimum.

## N-05 (Low -> Low, scope corrected) · Doc/code divergence on where OM mineralization lives

- **Where:** `lat.md/nutrient-herd-detail.md` line 17 vs
  `src/farmbench/engine/crop-nutrients.ts#applyCropNutrientUptake`.
- **What:** the doc says `applyCropNutrientUptake` credits OM mineralization;
  only the spatial cell function does, and the scalar function has no such term.
- **Correction (enhancement pass):** the live spatial owner is now
  `spatial/grid-tick.ts:753-758` -> `spatial/kernels.ts:140-143`; the cited
  `applyCropNutrientUptakeToCell` is unreachable (see N-01). The doc line 17
  still names the scalar function, which has no mineralization term
  (`crop-nutrients.ts:192-322`), so the divergence stands but the correct
  spatial target changed.
- **Fix:** correct the doc to name
  `spatial/kernels.ts#nutrientCellTick` (fed from `grid-tick.ts`), or add the
  term (with debit, per N-01) to the scalar path.

## N-06 · Low · No nutrient term in `yieldPotential`; profit edge saturates invisibly

- **Where:** `src/farmbench/engine/yield.ts#yieldPotential`.
- **What:** nutrients enter only through `dailyQualityProduct`; when other
  channels already drive quality toward zero, extra nutrient spend has almost
  no marginal return, and the profile read does not reveal that saturation.
- **Fix:** surface the current `cumulativeQuality` channel breakdown in field
  status so the agent can see which channel is binding.
- **Re-verified:** `yieldPotential` (`yield.ts:16-25`) still multiplies only
  catalog max yield × soil class × planting fitness × seed quality × population;
  `biologicalYield` (`yield.ts:27-33`) is where quality enters (source-verified).

## N-07 · Low · Nutrient profile read is instantaneous, not accumulated

- **Where:** `src/farmbench/tools/registry/observability.ts` line ~2567
  (`nutrientUptakeProfile`) vs settlement in
  `src/farmbench/engine/phenology.ts#dailyQualityProduct`.
- **What:** the read is computed from current pools/GDD; settlement uses the
  accumulated product. They can disagree after a mid-season stress.
- **Fix:** publish the accumulated nutrient channel next to the instantaneous
  profile.
- **Re-verified:** `get_nutrient_status` builds the profile from persisted
  `stand.soilNutrientUptakeKgHa` and current GDD (`observability.ts:2563-2577`);
  settlement accumulates `qualityHistory`/`cumulativeQuality`
  (`phenology.ts:717-735`) and `dailyQualityProduct` (`phenology.ts:740`)
  (source-verified).

## N-08 · Info · pH penalty saturates at 0.7

- **Where:** `src/farmbench/engine/soil.ts#phQualityFactor`.
- **What:** floors at 0.7 for pH ≤ 5 or ≥ 8, so further acidification (down to
  the 4.5 floor in `crop-operations.ts`) costs nothing more. This is a modelling
  choice, not a bug, but it understates lime value at the extremes.
- **Fix (if intended otherwise):** widen the floor or make the limb slope
  configurable; otherwise document the saturation as intentional.
- **Re-verified:** `phQualityFactor` (`soil.ts:737-744`) returns 1 in [6,7] and
  clamps at 0.7 on both limbs (source-verified).

## New findings (enhancement pass)

## NEW-01 · Medium · Grid nutrient rasters are write-once: uptake, fertilizer and mineralization never update the cell pools

- **Where:** `src/farmbench/engine/spatial/grid-tick.ts:738-765`;
  `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick:134-176`;
  `src/farmbench/engine/spatial/layers.ts:113-117,141-163`.
- **Evidence:** source-verified (grep over `src/farmbench`).
- **What:** `nutrientCellTick` returns `uptakeN/uptakeP/uptakeK`, but
  `updateDirtyChunks` keeps only `tick.nutrientQuality` (`grid-tick.ts:764`).
  No code writes `layers.nitrogenKgHa` / `phosphorusKgHa` / `potassiumKgHa`
  after allocation (`layers.ts:113-115`) and seeding (`layers.ts:154-156`);
  zone fertilizer commits mutate `zone.soil` through `applyFertilizerToZones`
  (`crop-zone-commit.ts:699`), not the raster. Within a season the grid
  nutrient channel therefore neither depletes from crop draw nor responds to
  fertilization, while OM mineralization is credited every tick (N-01).
- **Why it matters:** the spatial nutrient-quality overlay is a constant
  function of initial cell soil versus average seasonal demand; an agent that
  fertilizes a gridded field sees no change in per-cell nutrient quality, and
  a depleted field keeps reporting full sufficiency. This is the live-path
  successor to the stale N-01 reachability claim.
- **Fix:** after `nutrientCellTick`, debit the cell layers by the returned
  uptake (through `applyNutrientFlux` semantics), push zone fertilizer/lime
  applications into the overlapping cells (or re-derive layers from zone soil),
  and debit the organic source of `mineralizedN`.
- **Test:** positive - fertilize one zone, advance ticks, assert that zone's
  cell N rises and `qNutrient` rises; negative - unfarmed control cells keep
  their seeded values and change only through documented fluxes.

## Enhancement pass summary

- **Confirmed (5):** N-02, N-04, N-06, N-07, N-08.
- **Corrected (3):** N-01 (live owner is `nutrientCellTick`, not the unreachable
  `applyCropNutrientUptakeToCell`), N-03 (Medium -> Low; no numerical
  divergence today), N-05 (spatial target changed; scalar still has no term).
- **Invalidated (0).**
- **New (1):** NEW-01.
- Counts: confirmed/corrected/invalidated/new = 5/3/0/1.

<!-- closure-pass:start -->
## Closure pass

| Finding | Severity | Disposition | Evidence / canonical |
| --- | --- | --- | --- |
| N-01 | High | OPEN | `spatial/grid-tick.ts:753-758` credits `mineralizedN` into `kernels.ts:140-143`; no writer debits `organicMatterPct` (only the allocation fill at `layers.ts:113-118` exists), and no register fix covers it. |
| N-02 | Medium | DUPLICATE | `prompt_results/agent-environmental-readiness-v2/wet-soil-nitrogen-loss-farmer#NEW-01` - `crop-zone-commit.ts:1234-1243` passes no `nitrogenEfficacy` to `applyFertilizerToZones`, while the scalar path applies retention at `crop-operations.ts:517-528`. |
| N-03 | Low | BY-DESIGN | `crop-nutrients.ts:258-264` keeps the N wrapper over `yield.ts:102-109` by design (single-writer comment); it is numerically identical to `nutrientSufficiency` (`soil.ts:807`), so only maintenance drift remains. |
| N-04 | Medium | OPEN | `get_nutrient_status` (`observability.ts:2590-2618`) still publishes no burn headroom; burn thresholds remain in `spatial-nutrients-spray-health.ts:254-301`; no register fix. |
| N-05 | Low | OPEN | `lat.md/nutrient-herd-detail.md:17` still says `applyCropNutrientUptake` credits OM mineralization, but the scalar function (`crop-nutrients.ts:192-322`) has no mineralization term; the live term is spatial (`grid-tick.ts:753-758`). |
| N-06 | Low | OPEN | `yieldPotential` (`yield.ts:16-25`) still carries no nutrient term; nutrients enter only via `dailyQualityProduct` (`phenology.ts:740`) and field status exposes no channel breakdown. |
| N-07 | Low | OPEN | `get_nutrient_status` profile stays instantaneous from persisted uptake and current GDD (`observability.ts:2563-2577`) while settlement accumulates `qualityHistory` (`phenology.ts:717-735`); no accumulated channel is published. |
| NEW-01 | Medium | DUPLICATE | `prompt_results/agent-extra-readiness/spatial/14-layer-inventory-farmer#NEW-01` - same write-once N/P/K rasters (`layers.ts:113-115,154-156`; uptake from `grid-tick.ts:738-765` discarded except quality). |

Counts: 8 dispositioned - 0 fixed, 2 duplicate, 1 by-design, 0 deferred, 5 open, 0 needs-runtime.
<!-- closure-pass:end -->
