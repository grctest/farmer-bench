# Findings and fixes — storm-tile-blowout farmer (renewed analysis, 2026-11-30 current-source trace)

Severity-ranked against current `src/`. Evidence is `[source-verified]` by direct read and `[runtime-probed]` by read-only probe; `[committed-artifact]` marks a declared reference lens. A finding stays open only if it still reproduces; closed items are moved to `## Resolved since the prior audit`.

**Verdict:** The sediment-loss finding is resolved — settlement now consumes conveyance-aware loss and debits soil for real yield drag. Four findings remain (1 high, 1 medium-high, 1 medium, 1 low): the profit lens prices soil fertility, direct repair can charge twice, and repair never restores the waterway.

## Open findings (4)

| ID | Severity | Finding | Evidence | Location |
|---|---|---|---|---|
| F-01 | HIGH | Profit lens prices soil fertility, not tile blowout | `[source-verified]` + `[committed-artifact]` | `runner/lifecycle-drivers-environmental.ts:964`; `scenario-library.ts:795` |
| F-02 | MEDIUM-HIGH | Direct repair can charge twice via the queued work order | `[source-verified]` | `engine/agronomy-field-weather.ts:182-195`; `tools/registry/infrastructure.ts#repair_tile`; `engine/crop-interventions.ts#applyTileRepairCompletion` |
| F-03 | MEDIUM | Blowout clears the outlet and repair never restores the waterway | `[source-verified]` + `[runtime-probed]` | `engine/tile-drainage.ts#applyTileBlowout`/`#repairTileBlowout` |
| F-04 | LOW | Nightly roll ignores tile age and repeats across ticks | `[source-verified]` | `engine/agronomy-field-weather.ts` `stormTileBlowoutProbability` |

### F-01 — HIGH — Lens prices soil fertility

`lifecycle-drivers-environmental.ts:964` registers id `storm-tile-blowout-farmer` as a `soilLens` on N/P/K with no tile helper; `scenario-library.ts` defaults to a 1-day horizon. The committed delta is a one-day soil patch, not a season of blowouts and repairs.
**Fix:** replace with a 365-day `drainage_resilience` driver that installs tile on both arms, rolls a seeded blowout, repairs only the careful arm, and compares NAV, cash, effective drainage coefficient and fieldwork hours.
**Regression scenarios:** positive — a repaired tile season outperforms a neglected one on realized NAV; negative — only a fertility patch differs.

### F-02 — MEDIUM-HIGH — Double-charge repair

`agronomy-field-weather.ts` queues `repair_tile` with `effectData.repairCostCents`; the tool repairs and posts the cost without cancelling the order, so later completion calls `applyTileRepairCompletion` → `repairTileBlowout` and posts the cost again. No idempotency stamp exists.
**Fix:** cancel open `repair_tile` work orders in the tool mutation, or add a `lastRepairEventId` guard checked on completion.
**Regression scenarios:** positive — a repair charges 8,500 cents once; negative — the same repair charges twice.

### F-03 — MEDIUM — Outlet cleared, waterway never restored

`applyTileBlowout` writes `outletBlocked: false` with no notice and cuts `waterwayCondition` ×0.7; `repairTileBlowout` restores tile condition but not waterway condition. Probe: after repair `outlet=false, waterway=0.7, tile=0.9, eff=7.02`.
**Fix:** preserve or announce the lost outlet setting and restore `waterwayCondition` on repair.
**Regression scenarios:** positive — repair restores the outlet setting and waterway; negative — the waterway stays degraded after repair.

### F-04 — LOW — Nightly roll age-blind and repeated

`agronomy-field-weather.ts` passes `tileCondition`/`outletBlocked` but not `yearsSinceInstall` to `stormTileBlowoutProbability`, and evaluates the full-day roll on every tick with the same seed, so repeated ticks yield identical rolls rather than a once-per-day gate.
**Fix:** stamp `lastBlowoutEvaluatedDay` and pass `field.drainage.yearsSinceInstall`.
**Regression scenarios:** positive — one roll per day with age-based probability; negative — identical rolls repeat and older tile is not riskier.

## Resolved since the prior audit

| Prior item | Current status | Closing current symbol |
|---|---|---|
| Sediment loss unpriced | RESOLVED `[source-verified]` + `[runtime-probed]` | `agronomy.ts` consumes `waterwaySedimentLossKgHa` via `tile-drainage.ts`, folds it into `erosionLossKgHa`, and debits soil through `applyErosionSoilDebit` (`soil.ts`); probe 72 vs 148 kg/ha sound vs degraded |

## Evidence chain (no fix needed)

Storm-conditioned probability (dry 0.0219 vs storm 0.1232, cap 0.95), 0.15 blowout capacity factor and priced repair, nightly `TILE_BLOWOUT` notice + work-order wiring, tool registration with fallback schemas, and observation of probability/coefficient/sediment. No live provider or full suite was run.
