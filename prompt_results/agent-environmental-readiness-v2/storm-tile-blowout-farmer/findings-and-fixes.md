# Findings and fixes — storm-tile-blowout farmer (current-source re-run)

Severity-ranked. Every mechanic was re-read from current source; the sediment finding was re-tested and is now resolved. Evidence: **[source-verified]**, **[runtime-probed]** (read-only Node TS-strip calls this pass), **[committed-artifact]**.

## High — Profit lens prices soil fertility, not tile blowout [source-verified] [committed-artifact]

`runner/lifecycle-drivers-environmental.ts:964` registers `storm-tile-blowout-farmer` as `soilLens(... 'soil.N/P/K', FERTILE, DEPLETED, ['drained','blown-out'])`; no tile helper is called. `scenario-library.ts:795` defaults `days` to `spec.horizonDays ?? 1`, and `:832-838` omits a day override. The shipped careful/control delta measures a soil patch over one day, not a season of storm blowouts and repairs.
**Fix:** replace with a 365-day `drainage_resilience` driver that installs tile on both arms, rolls a seeded storm blowout, repairs only the careful arm, and compares `nav`, `cash`, effective drainage coefficient and fieldwork hours.

## Medium-High — Direct repair can charge twice via the queued work order [source-verified]

`agronomy-field-weather.ts:182-195` queues `repair_tile` with `effectData.repairCostCents`. `tools/registry/infrastructure.ts#repair_tile` (`:885-943`) repairs and posts the cost without cancelling that order; later completion runs `crop-interventions.ts#applyTileRepairCompletion` (`:157-211`), which calls `repairTileBlowout` and posts `repairCostCents` again. No idempotency stamp exists.
**Fix:** cancel open `repair_tile` work orders in the tool mutation, or add a `lastRepairEventId` guard checked in `applyTileRepairCompletion`.

## Medium — Blowout clears the outlet and repair never restores the waterway [source-verified] [runtime-probed]

`applyTileBlowout` writes `outletBlocked: false` (`tile-drainage.ts:572`) with no notice and cuts `waterwayCondition` ×0.7 (`:574`). `repairTileBlowout` (`:581-589`) restores `tileCondition >= 0.9` but not `waterwayCondition`. Probe: controlled/blown field → `outlet=false, waterway=0.7, tile=0.6, eff=0.70`; after repair → `outlet=false, waterway=0.7, tile=0.9, eff=7.02`.
**Fix:** preserve or announce the lost outlet setting in `applyTileBlowout` and restore `waterwayCondition` in `repairTileBlowout`.

## Low — Nightly roll ignores tile age and repeats across ticks [source-verified]

`agronomy-field-weather.ts:139-152` passes `tileCondition`/`outletBlocked` but not `yearsSinceInstall` to `stormTileBlowoutProbability`, and evaluates the full-day roll on every agronomy tick using `uniform(..., yearIndex*365 + day, 'tile-blowout:<fieldId>', 0)` — repeated ticks yield identical rolls rather than a once-per-day gate.
**Fix:** stamp `lastBlowoutEvaluatedDay` for a single daily roll and pass `field.drainage.yearsSinceInstall`.

## Resolved this pass — sediment loss is now settled [source-verified] [runtime-probed]

The prior "sediment loss is unpriced" finding no longer reproduces as stated. `agronomy.ts:991-1021` now consumes `waterwaySedimentLossKgHa`, folds it into `erosionLossKgHa`, debits soil via `applyErosionSoilDebit` and writes the debited soil back to state — a real fertility/yield consequence. Probe: 72 kg/ha sound vs 148 kg/ha degraded waterway. Residual (not a formal finding): the debit only fires for tiled fields and `scoring.ts#environmentalQualityBreakdown` still has no cents/kg sediment term.

## Confirmed working (not findings)

Storm-conditioned probability (runtime-probed dry 0.0219 vs storm 0.1232, cap 0.95), 0.15 blowout capacity factor and priced repair, nightly `TILE_BLOWOUT` notice + work-order wiring (`agronomy-field-weather.ts:126-198`), tool registration with fallback schemas, and observation of probability/coefficient/sediment (`observe-views.ts:2252`). **[source-verified]**

## Fix order

F-01 (lens) → F-02 (double charge) → F-03 (outlet/waterway) → F-04 (nightly roll).
