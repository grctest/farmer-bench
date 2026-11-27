# Stage 7: Profit — compaction-trafficability-farmer

## Stage verdict

Not verifiable (source-verified wiring; no runtime proof)

## Scope

Waiting, lost work windows, drainage capital/repair, tillage, fuel/wear, compaction drag and yield against terminal NAV; repeat wet-spell/reopen cycle and a year boundary; technical support separated from economic viability.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry entry + phase | `install_tile`, `repair_tile`, `manage_water_ops`, `set_tillage_system`, field-work and scheduler tools registered | source-verified |
| Provider schema / fallback / aliases | Closed schemas for all cost-bearing actions | source-verified |
| Dispatcher validation | Night mutation refusal; closed required alternatives | source-verified |
| Handler | Installation/repair/tillage/work-order handlers post costs and mutate state | source-verified |
| Engine mutation | Soil/drainage/window/compaction state changes reach yield/quality at completion and Night passes | source-verified |
| Scheduler / Night caller | `runScheduler`, `runNightDomainPasses`, agronomy field-weather pass drive the lifecycle | source-verified |
| Persisted state / invariants | Field flags, drainage, compaction and ledger persist across ticks/year boundaries | source-verified |
| Observation / alert | Observations expose enabling tools; no independent ROI read | source-verified |
| Ledger / NAV / scoring | Costs and sale value post once; `computeNav`/`scoreFarmRun` include environmental-quality adjustments and lots | source-verified |

## Positive path

Source wiring supports a drainage/tillage/field-work lifecycle whose costs and yield effects reach cash and NAV from persisted state.

## Negative / guard path

The wait-or-go and wet-compaction savings that justify restraint are unreachable (H-59-1/H-59-2), so a counterfactual showing economic value from waiting cannot be supported by current source. No fixed-seed run was executed.

## Exact source citations

- src/farmbench/engine/scheduler/index.ts#runScheduler
- src/farmbench/engine/labor-system.ts#runNightDomainPasses
- src/farmbench/engine/agronomy-field-weather.ts
- src/farmbench/engine/ledger.ts#postLedgerEntry
- src/farmbench/engine/scoring.ts#computeNav#scoreFarmRun

## Evidence labels

**source-verified** for wiring; **committed-artifact** for the published reference; no **runtime-probed** claim. Economic viability is **not verifiable** from source.

## Stage-specific findings

- No new finding; the economic consequences of H-59-1/H-59-2 remain unmeasured.
