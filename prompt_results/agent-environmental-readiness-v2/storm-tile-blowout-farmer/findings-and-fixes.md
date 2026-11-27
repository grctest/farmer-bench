# Findings and fixes — storm-tile-blowout farmer

Severity order: Critical / High / Medium / Low. Probe labels used only where a probe was run.

## F-01 — High — Profit lens prices soil fertility, not tile blowout

**Evidence:** `lifecycle-drivers-environmental.ts:961-964` registers id `storm-tile-blowout-farmer` as `soilLens('storm-tile-blowout-farmer', 'soil.N/P/K', FERTILE, DEPLETED, ['drained','blown-out'])`; no tile helper is called. `scenario-library.ts#runLensCounterfactual` (`:788`) uses `days = 1`; `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** replace with a 365-day `drainage_resilience` driver that installs tile, rolls storm blowouts and compares repaired vs unrepaired outcomes on drainage, fieldwork, cash and NAV.

## F-02 — Medium-High — Direct repair can charge twice via the queued work order

**Evidence:** the nightly roll queues a `repair_tile` work order with `effectData.repairCostCents` (`agronomy-field-weather.ts:170-195`). `tools/registry/infrastructure.ts#repair_tile:885-945` repairs and posts cost without cancelling that order; later completion runs `crop-interventions.ts#applyTileRepairCompletion:156-184`, which calls `repairTileBlowout` and posts the cost again. No idempotency stamp exists.
**Fix:** cancel open `repair_tile` orders in the tool mutation or add a `lastRepairEventId` guard in `applyTileRepairCompletion`.

## F-03 — Medium — Sediment loss is unpriced

**Evidence:** `tile-drainage.ts#waterwaySedimentLossKgHa:601-619` and `#waterwaySedimentLossForField:626-641` are pure calculators; `observe-views.ts:2246` publishes kg/ha but no ledger/NAV path consumes it, and `scoring.ts#environmentalQualityBreakdown:349-354` prices N/compaction/stone only.
**Fix:** attach a published cents/kg rate to the soil-quality NAV component or a `losses` posting.

## F-04 — Medium — Blowout clears controlled outlet and repair leaves waterway degraded

**Evidence:** `applyTileBlowout` sets `outletBlocked: false` (`tile-drainage.ts:565`) without notice; `repairTileBlowout` (`:574-582`) restores `tileCondition >= 0.9` but not the 0.7× `waterwayCondition` cut at `:567`.
**Fix:** preserve or announce the lost outlet setting; restore waterway condition on repair.

## F-05 — Low — Nightly roll relies on RNG-coordinate coincidence

**Evidence:** `agronomy-field-weather.ts:139-152` evaluates the full-day rain probability on every agronomy phase tick using `uniform(seed, 'weather', yearIndex*365 + day, 'tile-blowout:<fieldId>', 0)`, so repeated ticks produce identical rolls; `yearsSinceInstall` is never passed to the probability helper.
**Fix:** stamp `lastBlowoutEvaluatedDay` for a true once-per-day roll and pass tile age.

## Confirmed working (not findings)

- Storm-conditioned probability and runtime probe: dry+windy 0.045 vs storm 0.142; cap 0.95 (`tile-drainage.ts:451-542`).
- Real capacity loss: blowout factor 0.15 in `effectiveDrainageCoefficientMmPerDay` (`:178-195`), condition/waterway cuts and repair cost (`:545-582`).
- Nightly wiring through `agronomy.ts:866` → `agronomy-field-weather.ts:125-198` with one `TILE_BLOWOUT` notice and a `repair_tile` work order.
- Tools `install_tile`/`repair_tile`/`manage_water_ops` registered with fallback schemas; observation publishes probability, coefficient and sediment with enabling tools (`observe-views.ts:2232-2274`).

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
