# Gate 5 — Persistent

- **Verdict: Partially functional (source-verified).**
- **Evidence class:** source-verified; no 730-day replay executed.
- **Question:** do soil/water/pest/perennial stamps and repair records survive documented ticks, phases and crop years, and does the year rollover avoid a silent reset?

## Trace tuple

| Element | Detail |
|---|---|
| Public tool/action and schema | `end_phase`/`advance_one_day`/`end_day` (year rollover); `get_field_status`, `get_soil_report`, `get_perennial_status`, `get_events`, `get_drainage_status`, `get_water_status`. |
| Registration / availability predicate | Clock actions interactive; reads always visible at `full`. |
| Handler | `clock.ts#advancePhase` (day 365 night → `yearIndex+1, day 1, morning`); `tick.ts#runTick`; `facade.ts#endPhase`. |
| Engine mutation | No reset branch for the audited stamps: every system keeps state and reads its own year-indexed stamps. |
| Scheduler / Night caller | Canonical system order; agronomy, events, inventory, power, livestock. |
| Persisted state | Listed in the matrix below. |
| Observation / alert | Re-derived from persisted state each observation (e.g. `deepCompactionCarryoverAlerts`, `perennialBlockAlerts`, `soil:wfps:*`, `weeds` seedbank alerts). |
| Recovery action | Recovery is paid; it never clears history (only specific stamps through the repair tool). |
| Buyer / disposal gate | Reads persisted carried truth (gate 8). |
| Ledger / NAV settlement | Ledger and snapshot survive; `computeNav` reads the same persisted fields. |
| Exact source symbols | `clock.ts#advancePhase` (114); `agronomy.ts` field loop; `crop-completion.ts#advanceFieldCrop` boundary backfill; `perennial-blocks.ts#perennialBlockFactor` (1465); `cohort`/herd tick; `snapshot-storage.ts#writeSnapshotImpl` (62); `facade.ts#stateHash` (447); `scoring.ts#computeNav` (1141). |
| Evidence class | **source-verified** structurally. |

## 365-day carryover matrix

| Stamp | Survives rollover? | Evidence |
|---|---|---|
| `field.soil.waterMm` and nutrient pools | Yes — `updateSoilWithFlux` mutates the persisted `soil` object; nothing resets it on day 1 | source-verified |
| `field.drainage` (`tileBlowout`, `lastBlowoutYearIndex`, `tileBlowoutDetail`, `pondDepthMm`, `outletControl`) | Yes — `applyTileBlowout` + `stampTileBlowoutSeason` persist on field; `lastBlowoutYearIndex` prevents a same-year re-roll (repair does not re-arm) | source-verified |
| `field.burstUntilDay` / `burstCostPosted` | Yes — absolute-day bounded; `repair_burst_pipe` is the only clearer | source-verified |
| `infrastructure.runoffStamps` | Yes — bounded array `MAX_DRAINAGE_RUNOFF_STAMPS`; read back by `drainageRunoffStampsFor` | source-verified |
| `field.compaction` | Yes — decayed at Night by 0.999 unless denitrifying, never zeroed | source-verified |
| `field.deepCompaction`, `rootingDepthCm` | Yes — no decay at rollover; therefore persists unchanged | source-verified |
| `field.weedSeedbank` | Yes — advanced each tick by `advanceWeedSeedbank` | source-verified |
| `field.herbicideCarryover` | Yes — decays, no reset | source-verified |
| `field.fieldHistory` / `zoneHistories` | Yes — `withFieldHistoryOncePerCropYear` guards duplicates, bounded last 4 seasons | source-verified |
| `field.erosionLossKgHa`, `phosphorusStratification` | Yes — persisted fields | source-verified |
| `perennialBlock` (`yieldHistory`, frost injury, disease, prune season, last harvest year) | Yes — all year-indexed; no day-1 clear | source-verified |
| `herd` health/condition/heat-cold state | Yes — persisted; daily ticks decrement by absolute ordinal | source-verified |
| `deepCompactionCarryover` 0.90/yr value | **Disclosure only** — not written back to `field.deepCompaction`; settlement reads the raw field value (F-03) | source-verified |
| `state.events[]` | Yes — event ids are year-indexed so year-0 events remain history; **but** this enables F-02 campaign re-fire | source-verified |

## Year-boundary consistency

- `settleFieldWeatherAndSoil` reads `field.soil`, `field.drainage`, `field.winterisedYearIndex`, `field.burstUntilDay` at the new year — the same persisted stamps.
- `advancePestPressure` is recomputed per day from seeded drift plus `weedSeedbank`; `rotationPathogenPressure`/`rotationWeedPressure` read persisted `fieldHistory`.
- `perennialBlockFactor` uses `clock.yearIndex` for age and the persisted frost/disease/load/prune stamps.
- `computeNav` (1141) and `forcedLiquidationNav` (1358) read the same fields; `assertStateInvariants` validates bounds (source-verified; not run).

## 730-day continuation

Structurally supported (`clockAtTick`, `absoluteDay`-keyed stamps), but **not executed** in this pass. The claim "no reset" is source-verified; the claim "730-day replay reproduces the same legacy" is **not verifiable** without an authorised fixed-seed probe.

