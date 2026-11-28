# Findings and fixes — storm-tile-blowout farmer (re-run)

Severity order: Critical / High / Medium / Low. All findings re-verified this pass.

## F-01 — High — Profit lens prices soil fertility, not tile blowout

**Evidence (source-verified):** `lifecycle-drivers-environmental.ts:961-964` registers id `storm-tile-blowout-farmer` as `soilLens('storm-tile-blowout-farmer', 'soil.N/P/K', FERTILE, DEPLETED, ['drained','blown-out'])`; no tile helper is called. `scenario-library.ts#runLensCounterfactual` defaults `days = 1` (`:791`); `runAllLensCounterfactuals` (`:830-838`) omits it.
**Fix:** replace with a 365-day `drainage_resilience` driver that installs tile, rolls storm blowouts and compares repaired vs unrepaired outcomes on drainage, fieldwork, cash and NAV.

## F-02 — Medium-High — Direct repair can charge twice via the queued work order

**Evidence (source-verified):** `agronomy-field-weather.ts:182-195` queues a `repair_tile` work order with `effectData.repairCostCents`. The tool `infrastructure.ts#repair_tile` (`:885-943`) repairs and posts the cost without cancelling that order; later completion runs `crop-interventions.ts#applyTileRepairCompletion` (`:157-206`), which calls `repairTileBlowout` and posts the cost again. No idempotency stamp exists.
**Fix:** cancel open `repair_tile` work orders in the tool mutation or add a `lastRepairEventId` guard in `applyTileRepairCompletion`.

## F-03 — Medium — Sediment loss is unpriced

**Evidence (source-verified):** `tile-drainage.ts#waterwaySedimentLossKgHa` (`:601-619`) and `#waterwaySedimentLossForField` (`:626-641`) are pure calculators; `observe-views.ts:2246` publishes kg/ha but no ledger/NAV path consumes it, and `scoring.ts#environmentalQualityBreakdown` prices N/compaction/stone only.
**Fix:** attach a published cents/kg rate to the soil-quality NAV component or a `losses` posting.

## F-04 — Medium — Blowout clears the controlled outlet and repair leaves the waterway degraded

**Evidence (source-verified + runtime-probed):** `applyTileBlowout` sets `outletBlocked: false` (`tile-drainage.ts:565`) without a notice and cuts `waterwayCondition` ×0.7 (`:567`). `repairTileBlowout` (`:574-582`) restores `tileCondition >= 0.9` but not `waterwayCondition`. Probe: before `true/1/1` (outlet/waterway/tile) → blowout `false/0.7/0.6` → repair `false/0.7/0.9`.
**Fix:** preserve or announce the lost outlet setting and restore `waterwayCondition` on repair.

## F-05 — Low — Nightly roll relies on RNG-coordinate coincidence and ignores tile age

**Evidence (source-verified):** `agronomy-field-weather.ts:139-152` passes `tileCondition`/`outletBlocked` but not `yearsSinceInstall` to `stormTileBlowoutProbability`, and evaluates the full-day roll on every agronomy tick using `uniform(seed,'weather', yearIndex*365 + day, 'tile-blowout:<fieldId>', 0)` — repeated ticks produce identical rolls rather than a true once-per-day gate.
**Fix:** stamp `lastBlowoutEvaluatedDay` for a once-per-day roll and pass tile age.

## Confirmed working (not findings)

- Storm-conditioned probability (**runtime-probed**: dry+windy 0.0284 vs storm 0.1632; cap 0.95) (source-verified).
- Real capacity loss (blowout factor 0.15) and priced repair (source-verified + runtime-probed).
- Nightly wiring through `agronomy.ts:866` → `agronomy-field-weather.ts:125-198` with one `TILE_BLOWOUT` notice and a `repair_tile` order (source-verified).
- Tools `install_tile`/`repair_tile`/`manage_water_ops` registered with fallback schemas; observation publishes probability, coefficient and sediment (source-verified).

## Previously-reported items that no longer reproduce

None; all five prior findings still reproduce. Runtime probe confirms F-04 exactly.

## Recommended fix order

F-01 → F-02 → F-03 → F-04 → F-05.
