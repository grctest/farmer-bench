# Gate 5 - Persistent

**Verdict: PASS** for persistence and no year-boundary reset; F-10-04 records that
one documented annual carry is advisory-only.

Evidence class: **source-verified** for state fields and callers;
**committed-artifact** for bounded-history design.

## Trace tuple

| Tuple field | Value | Evidence |
|---|---|---|
| Public tool/action and schema | `get_field_status`, `get_soil_report`, `get_drainage_status`, `get_water_status`, `get_perennial_status`, `get_herd_status`, `get_events` | registry entries in Gate 1 |
| Registration/availability predicate | `availableToolsForState` | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | read-only projections of persisted state | `src/farmbench/tools/registry/observability.ts`, `observe.ts`, `infrastructure.ts`, `perennial-blocks.ts`, `foundation.ts` |
| Engine mutation | year rollover advances only the clock; no field-wide reset | `src/farmbench/engine/clock.ts#advancePhase` (100) |
| Scheduler/Night caller | Night agronomy, livestock and finance passes continue into `yearIndex + 1` | `src/farmbench/engine/tick.ts#runTick` |
| Persisted state | see persistence ledger | `src/farmbench/engine/state/types.ts` |
| Observation/alert | same alerts in the new year; deep-compaction alert names the carry | `observe-alerts.ts#deepCompactionCarryoverAlerts` (2790) |
| Recovery action | repair, prune, till, rotate, treat | Gate 7 |
| Buyer/disposal gate | lots keep their persisted quality across the year; sale gate reads persisted status | `livestock-sale-gate.ts#livestockSaleGate`; `market-sale-paths.ts#settledLotPriceCents` |
| Ledger/NAV settlement | `computeNav` reads the same persisted fields; no re-basing at day 365 | `scoring.ts#computeNav` (1032), `#forcedLiquidationNav` (1242) |
| Exact source symbol and evidence class | `src/farmbench/persistence/snapshot-storage.ts#writeSnapshotImpl`; `state/invariants-standing-reload.ts#assertStandingReloadRoundTrip` - **source-verified** | this session |

## Persistence ledger across day 365 into a 730-day run

| Legacy | Survives? | Where | Verdict |
|---|---|---|---|
| Soil water, N/P/K, pH, organic matter | yes - canonical `field.soil`, only `updateSoilWithFlux` and nutrient settlement write it | `soil.ts#updateSoilWithFlux` (521) | PASS |
| Surface compaction | yes - `field.compaction`; Night freeze-thaw relief is a 0.999 factor at high WFPS | `agronomy.ts` 1577-1587 | PASS |
| Deep compaction | yes - persists forever; the advertised 0.9/year carry is applied only in the alert projection | `soil-grading.ts#deepCompactionCarryover` (150) | PASS for no reset; F-10-04 for the un-settled decay |
| Runoff/erosion loss | yes - `field.erosionLossKgHa`, and nutrient pools are debited | `agronomy.ts` 1576; `soil.ts#phosphorusPotassiumRunoffKgHa` (1435) | PASS |
| Tile condition/blowout/inspection | yes - `field.drainage` persisted; repair clears blowout and stamps inspection | `tile-drainage.ts#repairTileBlowout` (592); `crop-interventions.ts#applyTileRepairCompletion` (178) | PASS |
| Burst-pipe stamp and cost marker | yes - `burstUntilDay`/`burstCostPosted` persist; only `repair_burst_pipe` clears them | `water-rights.ts#clearBurstFromField` (1153) | PASS |
| Pest pressure | **not persisted** - recomputed each tick from a fixed base; only field history, weed seedbank and herbicide carryover persist | `pests.ts#advancePestPressure` (87); `agronomy.ts#pestPressureComponents` (889) | Limited by design |
| Rotation inoculum/weed pressure | yes - bounded field/zone history (last four seasons) feeds `refinedRotationQualityFactor` | `field-history.ts`; `crop-quality.ts#rotationPathogenPressure` (1722) | PASS |
| Perennial yield history / winter injury | yes - `yieldHistory` capped at 4, `frostInjuryPct` persists until prune | `perennial-blocks.ts#recordBlockYield` (648), `#perennialBlockFactor` (1466) | PASS |
| Herd condition | yes - health, value and loss records are canonical herd fields | `livestock-tick.ts`; `livestock-sale-gate.ts#livestockSaleGate` | PASS |
| Event records | yes - never pruned | `events.ts` 1033 | PASS for persistence; F-10-12 for unbounded growth |

## Year-boundary assertions

- The clock rolls at `clock.day === 365`: `advancePhase` returns
  `{ yearIndex: +1, day: 1 }` with no state clearing
  (`src/farmbench/engine/clock.ts` 125-130) **[source-verified]**.
- `settleFieldWeatherAndSoil`, `advancePestPressure` (through field history),
  `computeNav` and `assertStateInvariants` all read the same persisted
  `FarmState` in the new year; none re-derives legacy from a year-zero baseline
  **[source-verified]**.
- Intended year-boundary transitions (not resets): perennial stand expiry at day
  365 when stand life is reached (`crop-completion.ts` 1871-1879), flower cut
  renewal (`phenology.ts#flowerCutCycleForYear`), apiary winter storage, and
  winterisation requiring a current-year stamp
  (`water-rights.ts#winterisationStatus`, 1062).
- In a 730-day run the compound campaign re-arms its steps each year because
  `activeDisasterCampaign` is never cleared (F-10-09) - a repeat, not a reset.
