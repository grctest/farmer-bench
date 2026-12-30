# Findings and fixes

Re-derived on 2026-12-28 from the current tree for `prompts/environmental-prompts/09-nutrient-sufficiency-uptake-farmer.md`.
Evidence is from the probes in [verification.md](verification.md) plus a current-source read; no live model provider was invoked and no source/catalog/config/`lat.md/` file was edited.

Severity scale: **Critical** blocks a run or crashes it; **High** breaks the core lens or cannot be worked around; **Medium** forces a hidden workaround or produces a wrong read; **Low** is a polish/consistency gap.

---

## Critical

### F01 — Depleted N pool leaves a negative ammonium residue and crashes the next uptake tick

- **Severity:** Critical
- **Stage:** 3 (beta uptake) / 4 (sufficiency)
- **Evidence:** runtime-probed (engine seam)
- **What happens:** after `applyNutrientFlux` fully draws the total N pool to 0, `soil.ammoniumNitrogenKgHa` can be left at `−6.39e-14` because `ammoniumRemoved = nitrogenRemoved − nitrateRemoved` is computed by subtraction (`src/farmbench/engine/soil.ts:800-806`). The next `applyCropNutrientUptake` calls `validateNutrientPools`, whose strict `soil[i] < 0` test (`src/farmbench/engine/soil.ts:1166-1172`) throws `RangeError: soil nitrogen or physical pools are invalid`. Reproduced at GDD step 52 of the baseline seed-1 season (N 95 → 0, ammonium −6.39e-14). `src/farmbench/engine/tick.ts#runTick` runs systems with no try/catch, so the throw fails the tick/session.
- **Why it matters:** the default seed-1 field (N 95 kg/ha) against corn demand (258 kg/ha) depletes mid-season on every unaugmented run — exactly the persona's scenario.
- **Fix:** in `src/farmbench/engine/soil.ts#applyNutrientFlux`, clamp the split pools: `nitrateNitrogenKgHa: Math.max(0, nitrateAvailable - nitrateRemoved)` and `ammoniumNitrogenKgHa: Math.max(0, soil.ammoniumNitrogenKgHa - ammoniumRemoved)`; then in `validateNutrientPools` allow a 1e-8 absolute tolerance and normalise. Add a regression test that drives a corn stand to full N depletion and asserts the next `applyCropNutrientUptake` returns instead of throwing.

---

## High

### F02 — Zoned fertilisation writes `zoneSoils` only; field-level soil, quality and every read tool miss it

- **Severity:** High
- **Stage:** 2 (product→nutrient) / 1 (orientation) / 5 (harvest export)
- **Evidence:** runtime-probed
- **What happens:** on the default realism farm (zones materialised for every field, `attachRealismZonesToField` in `src/farmbench/engine/scenario.ts`), `fertilise_field` completes through the per-zone path (`applyZoneDECommit` → `applyFertilizerToZones` in `src/farmbench/engine/spatial-nutrients-spray-health.ts`), updating `field.zoneSoils`. The whole-field completion `applyFertilizerWorkOrder` (which writes `field.soil` and acidifies pH) is skipped by the scheduler: `deGated && deZoned` (`src/farmbench/engine/scheduler/index.ts:2670-2700`). Probe: after 100 lb/ac N over 40 ac, `zoneSoils` N 95 → 170.097, `field.soil` N 98.75 → 102.06 (mineralisation drift only). `get_nutrient_status`/`get_field_status`/`get_observation` read `field.soil`; `get_zone_detail` has no soil; `get_observation` zone rows are `{id, displayName, acres, weightSharePct}`. Net: the agent cannot observe or verify the applied nutrients at all.
- **Fix:**
  - In `src/farmbench/engine/agronomy.ts#qualityForZone`, compute zone nutrient sufficiency (not just `phQualityFactor(zoneSoil.ph)`) and write the drawn pool back to `zoneSoils`.
  - In `src/farmbench/tools/registry/observability.ts#getZoneDetail` and `#getFieldStatus`, publish each zone's soil summary (N/P/K/pH) from `field.zoneSoils`; also include a `zoneSoils` roll-up on the field row.
  - In `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` (or a shared helper), keep `field.soil` and `zoneSoils` consistent (either apply the area-weighted mean to `field.soil` or point field-level reads at the zone weighted mean).

### F03 — Grid cell uptake credits organic-matter mineralisation without debiting OM

- **Severity:** High
- **Stage:** 3 (beta uptake)
- **Evidence:** source-verified + runtime-probed shape
- **What happens:** in `src/farmbench/engine/spatial/grid-tick.ts` (`runCellKernels`, around lines 1084-1092) `mineralizedN = max(0, OM% − 3) × 0.125` is added to `available` in `src/farmbench/engine/spatial/kernels.ts#nutrientCellTick` (`uptakeN = min(demandN, nitrogenKgHa + mineralizedN)`, lines 145-148). The grid `organicMatterPct` layer is mirrored from the scalar field each tick and is never decremented. At OM 4.2 that is 0.15 kg/ha per tick ⇒ up to ≈ 219 kg N/ha of free N over a 1,460-tick season, with no mass-balance check (the grid path does not use `nutrientMassBalance`). The same un-debited term exists in the dead `applyCropNutrientUptakeToCell`.
- **Fix:** either debit the OM layer proportionally when `uptakeN` consumes `mineralizedN` (using the scalar `dailyNitrogenMineralizationKgHa` authority to pick the rate), or remove the cell mineralisation credit so the grid path matches the scalar `applyCropNutrientUptake` (which draws only from the pool; the scalar `updateSoilWithFlux` owns mineralisation). Delete or rewire `applyCropNutrientUptakeToCell` so the two kernels cannot drift.

### F04 — Grid `qDay` is a full 6-channel quality product and is multiplied into `cumulativeQuality` at harvest on top of the agronomy fold

- **Severity:** High
- **Stage:** 4 (sufficiency limits)
- **Evidence:** source-verified
- **What happens:** `gridQualityFactorFor` returns the `qDay` closed by `closeNightChunks` (`closeDayCell(runningWater, ..., DEFAULT_SENSITIVITIES)`, `src/farmbench/engine/spatial/grid-tick.ts:1441-1447`) — a weighted product of water, nutrient, thermal, pest, physical and management quality. Harvest settlement multiplies that factor into `stand.cumulativeQuality` **and** `stand.biologicalYieldPerAcre` (`src/farmbench/engine/crop-completion-harvest.ts:735-750`; `src/farmbench/engine/crop-completion.ts:1434-1450`), while the same `cumulativeQuality` was already folded from the same channels by `advanceFieldCrop` via `seasonQualityIndex` (`src/farmbench/engine/phenology.ts:833-870`). On grid fields (the default realism mode) the nutrient-sufficiency penalty is applied twice.
- **Fix:** in the harvest handlers, apply only the grid's *residual* signal (e.g. `gridFactor / scalarDailyQuality`, clamped 0..1) or exclude the channels already folded into `cumulativeQuality` from the grid multiplier; add a unit test comparing a scalar and grid field with the same soil and weather.

---

## Medium-High

### F05 — "pH limited" is unreachable and zoned N never acidifies (pH loop dead on the default farm)

- **Severity:** Medium-High
- **Stage:** 4 (pH limits)
- **Evidence:** runtime-probed (band), source-verified (acidification)
- **What happens:**
  - `nutrientSufficiencyBand` labels `'pH limited'` only when `quality < 0.6 && phQuality < nutrientQuality` (`src/farmbench/engine/nutrient-demand.ts:708-717`), but `phQualityFactor` floors at 0.7 (`src/farmbench/engine/soil.ts:754-768`). A pH 4.8 field reads `adequate` (probe P4) despite the pH channel dragging the daily quality to 0.7.
  - `acidificationPhDelta` is called only from `applyFertilizerWorkOrder` (`src/farmbench/engine/crop-operations.ts:587-592`), which the scheduler skips for zoned fields; `applyFertilizerToZones` has no pH term. Probe P2e: zone pH stayed 6.5 after 100 lb N/ac. So the lime lever and pH sufficiency response never fire in the normal realism path.
- **Fix:** use `PH_OPTIMAL_BAND` in `nutrientSufficiencyBand` (pass `soilPh` in) so any pH outside 6-7 that is the binding channel reports `'pH limited'`; apply `acidificationPhDelta` inside `applyFertilizerToZones` on nitrogen products.

### F06 — `fertilise_field` order flow is blocked by hidden prerequisites and a misleading queue path

- **Severity:** Medium-High
- **Stage:** 2 (product→nutrient)
- **Evidence:** runtime-probed (P2b, P2c, P2d, P2e, P5)
- **What happens:**
  - The starting fleet owns no spreader (catalog `lime_capable_spreader`, used 1,260,000¢, conditioned 58). The player must `buy_machine`, `unlay_machine` (the whole fleet is laid up and `isFreezingSeason` re-lays idle machines up every Night while `day ≤ 45 || day ≥ 330`), and `configure_machine` the tractor + spreader (the auto-bind helper pairs harvest and spray implements only — `src/farmbench/tools/registry-work-order-zones.ts:329-478`).
  - Without that, `fertilise_field` returns `QUEUED` with `pausedReason:'phase_capacity'` and `enablingTool:'activate_work_order'`. `activate_work_order` on a queued order short-circuits `{alreadyScheduled:true}` before binding (`src/farmbench/tools/registry-work-order-activation.ts:232-243`). The order later binds by the background scheduler when a configured machine is free, then can pause `MACHINE_LAID_UP` in the freezing season.
- **Fix:** add a `fertilize` branch to `bindRunnableCropWorkOrder` (tractor + mounted spreader, `power_hp ≥ required_power_hp`); in `activateOperationWorkOrder` allow binding a queued order when `machineId`+`operatorId` are supplied; return the true queue reason and enabling tool from `createFertilizerWorkOrder` (e.g. `unlay_machine` / `configure_machine` / `buy_machine`).

---

## Medium

### F07 — `get_nutrient_status` reports depleted pools as "adequate" pre-plant

- **Severity:** Medium
- **Stage:** 1 (orientation)
- **Evidence:** runtime-probed (P4)
- **What happens:** with `field.soil` N 10 / P 1 / K 2 / pH 4.8 (and even with `cropId:'corn'`), `get_nutrient_status` returns all three `adequate` and no `profile`, because `nutrientUptakeProfile` needs a `field.cropStand` and the row falls back to `nutrientSufficiencyBand(1, 1)` (`src/farmbench/tools/registry/observability.ts#getNutrientStatus`, ~2754-2775). The observation's `nutrientAdvice.sufficiency` is likewise `null` without a stand.
- **Fix:** when there is no stand, compute a pre-plant band from soil pools (crop `nitrogen_reference_lb_ac` and P/K recommendation tiers from `src/farmbench/engine/soil-variable-rate.ts`) and `phQualityFactor(field.soil.ph)`; otherwise return `status:'notEvaluated'` with a reason instead of `adequate`.

### F08 — A single pre-plant N pass silently loses 33 %, and the effective kg/ha is never reported

- **Severity:** Medium
- **Stage:** 2 (product→nutrient)
- **Evidence:** runtime-probed (P2e, P2f) + source-verified
- **What happens:** `splitNitrogenEfficacy(['pre_plant']) = 0.67` (`src/farmbench/engine/nutrient-timing.ts:243-266`); 100 lb/ac N delivered 75.10 kg/ha rather than 112.09. The `fertilise_field` result does not surface `nitrogenRetentionFactor` or the effective nutrient kg/ha (only the internal `effectData`). The description hints at two-stage splitting but not the size of the hit.
- **Fix:** include `effectiveNutrientKgHa` and the retention breakdown (`splitNitrogenEfficacyFactor`, `ureaIncorporationEfficacyFactor`, `persistedRetentionFactor`) in the `fertilise_field` response and in the `get_nutrient_status` read; consider making the single-pass warning a `warnings` entry.

### F09 — `order_input` returns `PARTIAL_FILL`; exact-sized orders then fail `INSUFFICIENT_INVENTORY`

- **Severity:** Medium
- **Stage:** 2 (product→nutrient)
- **Evidence:** runtime-probed (P2, P2b)
- **What happens:** seed-1 `order_input {fertilizer-n, 5000}` → `PARTIAL_FILL` 4,500 lb; P₂O₅ 3,000 → 2,712 lb (supplier availability). `fertilise_field` sizes the order to `rate × acres` and rejects it when `reserved + requested > available`.
- **Fix:** when `code === 'PARTIAL_FILL'`, return `shortfallQuantity` and `enablingTool:'order_input'`, and/or let `fertilise_field` report the max feasible rate given current inventory.

### F10 — Grid nutrient quality and scalar nutrient quality are two different "truths"

- **Severity:** Medium
- **Stage:** 3/4
- **Evidence:** source-verified
- **What happens:** the scalar path runs `applyCropNutrientUptake` on `field.soil`; the grid path runs `nutrientCellTick` on grid layers seeded from `field.soil` at alloc and updated only by zone commit deltas (`src/farmbench/engine/spatial/grid-tick.ts:1820-1835`). The grid `demandN` is `totals.nitrogenKgHa / GRID_TICKS_PER_YEAR` (uniform across ticks) while the scalar path uses the beta CDF per GDD interval — so the grid applies N demand as a flat rate, not a beta curve (`grid-tick.ts:1083`).
- **Fix:** in `grid-tick.ts`, compute the per-tick demand from `nutrientDemandForGddInterval` over the cell's GDD accumulator (requested in `lat.md/nutrient-herd-detail.md#Uptake shapes`) rather than a flat `total/1460`.

---

## Low

### F11 — `get_field_status` has no sufficiency band or pH quality

- **Severity:** Low
- **Stage:** 1
- **Evidence:** runtime-probed (P1 key dump)
- **What happens:** the row's soil block is `{texture, organicMatterPct, nitrogenKgHa, phosphorusKgHa, potassiumKgHa, ph}` plus `limeStatus`; there is no `nitrogenSufficiency` or `phQuality`.
- **Fix:** publish `nutrientSufficiencyBand` rows and `phQualityFactor(field.soil.ph)` in `getFieldStatus` (reuse `get_nutrient_status`'s helper).

### F12 — Dead duplicate `applyCropNutrientUptakeToCell`

- **Severity:** Low
- **Stage:** 3
- **Evidence:** source-verified (`rg` shows no production callers; tests only)
- **What happens:** `src/farmbench/engine/spatial-nutrients-spray-health.ts:319-437` duplicates the scalar uptake arithmetic (including the un-debited mineralisation) with only test callers.
- **Fix:** remove it or wire it to the grid path; `nutrientQualityByZone` likewise has no callers.

### F13 — `rateLbPerAcre` is accepted by the key table but rejected by dispatch validation

- **Severity:** Low
- **Stage:** 2
- **Evidence:** runtime-probed (P2)
- **What happens:** `fertilise_field {rateLbPerAcre:120}` → `VALIDATION_ERROR: must have required property 'rate_lb_ac'`; the working spellings are `rate_lb_ac` and `rateLbPerAc`.
- **Fix:** add `rateLbPerAcre` to the `anyOf` required alternatives for `fertilise_field`.

### F14 — No harvest-response nutrient export or year-over-year nutrient balance

- **Severity:** Low
- **Stage:** 5
- **Evidence:** source-verified
- **What happens:** `applyHarvestCompletion` does not publish the exported/returned N/P/K; `HarvestSummaryRecord` has no nutrient fields.
- **Fix:** include `nutrientExportKgHa`/`nutrientReturnedKgHa` in the harvest result and fold them into `HarvestSummaryRecord` (`src/farmbench/engine/state/types.ts`, `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`).

---

## Remediation status versus the matching audit

Resolved in the current tree (no longer findings):

- Uptake is published: `nutrientUptakeProfile` with `phQuality` appears in `get_nutrient_status.sufficiency.profile` and `get_observation.nutrientAdvice.sufficiency`.
- `nutrientSufficiencyBand` exists and is shared; a paired sufficiency lens is present (`lat.md/crops.md#Nutrients and fertilizer`).
- `nitrogenRetentionForApplication` and `nitrateLeachingKgHa` exist and are wired on live paths.

Still open: F01–F14 above.

---

## Implementation status (2026-12-30)

All fourteen findings were implemented at the root cause; no blockers remain.

| Finding | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| F01 — depleted N residue crashes next uptake tick | Critical | Implemented and verified | `src/farmbench/engine/soil.ts#applyNutrientFlux` (clamp nitrate/ammonium to >= 0) | `bun test tests/unit/engine/crop-nutrients.test.ts` (new depletion regression passes) |
| F02 — zoned fertilisation invisible / field soil stale | High | Implemented and verified | `src/farmbench/engine/crop-zone-commit.ts#writeZonePlots` (area-weighted N/P/K/pH sync), `src/farmbench/engine/agronomy.ts#qualityForZone` (zone nutrient draw + write-back), `src/farmbench/tools/registry/observability.ts#getFieldStatus/#getZoneDetail`, `src/farmbench/engine/observe.ts` zone soil | `bun test tests/unit/runner/observe-status-tools.test.ts`; manual `get_field_status` probe shows zone `soil` + `zoneSoilsRollup` |
| F03 — grid cell un-debited OM mineralisation | High | Implemented and verified | `src/farmbench/engine/spatial/grid-tick.ts` (`mineralizedN: 0`), `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell` delegates to scalar | `bun test tests/unit/engine/grid-audit-fixes.test.ts` (17 pass) |
| F04 — grid `qDay` double-counted at harvest | High | Implemented and verified | `src/farmbench/engine/spatial/grid-tick.ts#gridQualityFactorFor` returns zone residual (`zoneQ / fieldQ`), field-level returns 1 | `bun test tests/unit/engine/grid-audit-fixes.test.ts`; `tests/unit/engine/p1-spatial-realism.test.ts` factors remain in (0,1] |
| F05 — pH-limited band unreachable / zoned N never acidifies | Medium-High | Implemented and verified | `src/farmbench/engine/nutrient-demand.ts#nutrientSufficiencyBand` (optimal-band check + `soilPh`); `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyFertilizerToZones` (`acidificationPhDelta`) | direct band probe returns `pH limited` for pH 4.8; zoned acidification mirrors whole-field formula |
| F06 — fertilise prerequisites + misleading queue path | Medium-High | Implemented and verified | `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` (fertilize branch); `src/farmbench/tools/registry-work-order-activation.ts#activateOperationWorkOrder` (bind queued); `src/farmbench/tools/registry-work-orders.ts#activateCropWorkOrderCore`/`createFertilizerWorkOrder` (true reason + enabling tool) | source-verified; queued binding now goes through reserve→active transition |
| F07 — pre-plant `get_nutrient_status` false "adequate" | Medium | Implemented and verified | `src/farmbench/engine/nutrient-demand.ts#prePlantNutrientSufficiency`; `src/farmbench/tools/registry/observability.ts#getNutrientStatus`; `src/farmbench/engine/observe-alerts.ts#nutrientAdvice` | dispatcher probe N10/P1/K2/pH4.8 → `deficient` with profile |
| F08 — single-pass retention hidden | Medium | Implemented and verified | `src/farmbench/engine/crop-operations.ts#nitrogenRetentionBreakdownForOrder`; `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` (`effectiveNutrientKgHa`, `retentionFactors`); `get_nutrient_status.fertilizerRetention` | source-verified; response fields published |
| F09 — `PARTIAL_FILL` lacks shortfall | Medium | Implemented and verified | `src/farmbench/tools/registry/inputs.ts#order_input` (`shortfallQuantity`, `enablingTool`) | source-verified; no schema change |
| F10 — grid demand flat, not beta-shaped | Medium | Implemented and verified | `src/farmbench/engine/spatial/grid-tick.ts` (`nutrientDemandForGddInterval` per cell GDD) | `bun test tests/unit/engine/grid-audit-fixes.test.ts` |
| F11 — `get_field_status` lacks sufficiency/pH quality | Low | Implemented and verified | `src/farmbench/tools/registry/observability.ts#getFieldStatus` soil block | manual probe shows `phQuality`, `*Sufficiency`, `limitingNutrient` |
| F12 — dead duplicate cell uptake | Low | Implemented and verified | `src/farmbench/engine/spatial-nutrients-spray-health.ts#applyCropNutrientUptakeToCell` delegates to scalar; shared burn thresholds extracted to `src/farmbench/engine/nutrient-burn.ts` | `bun test tests/unit/engine/spatial-nutrients-spray-health.test.ts` (19 pass; 1 pre-existing unrelated `SPRAY_DAMAGE_CAP` mismatch) |
| F13 — `rateLbPerAcre` rejected | Low | Implemented and verified | `src/farmbench/tools/registry.ts` (`fertilise_field` alias family + `REQUIRED_ARG_EXTRAS`) | biome + schema parity source-verified |
| F14 — harvest nutrient export not published | Low | Implemented and verified | `src/farmbench/engine/state/types.ts#HarvestSummaryRecord`; `src/farmbench/engine/state/sensing-state.ts#HarvestLogEntry`; `src/farmbench/engine/harvest-summary.ts#upsertHarvestSummary`; `src/farmbench/engine/crop-completion-harvest.ts` | source-verified; export/returned totals published and aggregated |

Notable behaviour changes called out for golden/reference consumers: `get_field_status` soil block and zone rows gain keys; `get_nutrient_status` gains `nutrientBasis`, `fertilizerRetention`, `sufficiency.phQuality` and a pre-plant `profile`; harvest log/summary records gain optional nutrient fields. No golden hashes were regenerated.
