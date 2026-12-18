# Stage 4 — Settings, hygiene and calibration

**Stage verdict: Fully functional**

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Cadence 2–3/day is persisted on `herd.milkingsPerDay`, not a caller label | `collectLivestock` uses `herd.milkingsPerDay ?? 2`; `livestock-tick.ts#advanceHerdForTick` line 1049; `capacity.ts` uses `herd.milkingsPerDay ?? 2` | source-verified | Pass |
| Mastitis pressure .004/day at 2× and .008/day at 3× is live | `livestock-tick.ts` line 1099; `livestock-cohorts.ts#advanceDairyCows` line 1209 | source-verified | Pass |
| Calibration kinds/intervals include a real parlor seam (`milking_parlor`, 180 d, 1.5 h) | `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#CALIBRATION_WORKER_HOURS` | source-verified | Pass |
| Overdue parlor calibration changes components/SCC and raises an actionable notice | `collectLivestock` lines 1461–1465, 1666, 1749–1755, 1962–1977 | source-verified | Pass |
| `calibrate_equipment kind=milking_parlor` is provider-visible and stamps vacuum/liner state | `tools/registry/machinery-logistics.ts#calibrateToolEntry`, `#calibrationKindsForMachine` | source-verified | Pass |
| Withdrawal is read from real treatment state; treated cow milk cannot ship early | `collectLivestock` lines 1624–1665; `livestock-health.ts#checkLivestockSaleAllowed`, `#withdrawalTicksRemaining`; `livestock-cohorts.ts#checkAnimalSaleAllowed`, `#saleGateForHerd` | source-verified | Pass |
| `applyCalibrationConsequences` is a work-order pass with no parlor branch | `machinery-system.ts#applyCalibrationConsequences` (lines 1215–1299) | source-verified | Pass with note: parlor consequence is implemented at collect, not Night |

## Complete trace

- **Tool/action/schema.** `calibrate_equipment` (`machinery`, `calibrate`, `M/A/E`) requires `kind`; `machining_parlor` kind admitted only for `equipmentId === 'milking_parlor'` (`calibrationKindsForMachine` by-id map and the explicit check at lines 263–276); aliases `workerId/worker_id/operatorId/operator`.
- **Registration/availability.** Single `calibrateToolEntry`; `TOOL_REGISTRY` uniqueness; refused when laid up (`MACHINE_LAID_UP`) or freezing (`FROZEN_GROUND`) with a retry hint.
- **Handler/mutation.** Stamps `calibrationDays[kind] = dayOrdinal`, `vacuumKpa: 42`, `linerHours: 0` for a parlor; consumes `CALIBRATION_WORKER_HOURS.milking_parlor = 1.5` through `updateWorkerDay`, accruing pay rather than posting a separate repairs/cash line.
- **Engine mutation.** Collect reads `calibrationDue('milking_parlor', parlor.calibrationDays?.['milking_parlor'] ?? 0, ordinal)`: overdue adds `+120` SCC and multiplies `componentMultiplier`/`netMultiplier` by `0.9`; same collect emits `CALIBRATION_STATUS` notice naming `calibrate_equipment kind=milking_parlor`. Bulk tank uses the separate `thermostat` kind (180 d) via `dairy-operations.ts#bulkTankCoolerCapacityCPerTick` and `THERMOSTAT_LAPSE_CAPACITY_FACTOR = 0.6`.
- **Scheduler/Night.** Mastitis and SCC accrue in `advanceHerdForTick` at Night: `(milkings === 3 ? 0.008 : 0.004) × beddingPressureMultiplier`, plus missed-session and bedding helpers (`mastitisRiskFromMissedMilking`, `mastitisRiskFromBedding`). Per-head `advanceDairyCows` uses the same 0.004/0.008 rate on the `herd.individual` stream; `perHeadDairyAuthority` folds worst-SCC/clinical count into the lot.
- **Persisted state/invariants.** `MachineState.calibrationDays`, `linerHours`, `vacuumKpa`; `HerdState.milkingsPerDay`, `scc`, `mastitis`, `missedMilkings`, `treatments`; `AnimalState.scc`, `lactationDay`. Dispatcher invokes `assertStateInvariants` after invoke.
- **Observation/alert.** `CALIBRATION_STATUS` notice; `get_machinery_status` publishes `calibrationDays` and `linerHours`/`vacuumKpa`; `machineryServiceDiagnostics` publishes `staleCoolerStamp` for a parlor with a lapsed thermostat; `get_dairy_status` publishes SCC/mastitis/withdrawal.
- **Ledger/NAV.** Calibration itself posts no cash; the worker-hour pay accrues through the labour seam. Its component/SCC effect changes the milk lot's settled value once at collect and the Night yield, hence NAV/receivables indirectly.
- **Repeat/economical.** A second calibration before 180 days stamps a new ordinal and clears the debit; guard paths (laid-up, frozen, wrong kind) fail without writing. No runtime probe.

## Resolved since prior audit

- `no-calibration-seam` finding is resolved: `milking_parlor` is a first-class `CALIBRATION_KINDS` entry with interval 180 d, a provider-visible tool, a live collect consequence and a notice with the enabling tool.

Back to [pack index](README.md).
