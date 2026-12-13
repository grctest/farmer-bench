# Stage 3 - Ground truth (scouting, soil tests, zones, prescriptions)

Does sampling create usable management zones and prescriptions, and does
`variable_rate_apply` persist audited plans that normal fertilisation consumes?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed | `scout_field`, `scout_field_visit`, `soil_test`, `variable_rate_apply` each registered exactly once (`info-economy.ts`; `field-work.ts#fieldWorkToolEntries`; `observability-variable-rate.ts#variableRateApply`) | source-verified | pass |
| Reachable - scout | cash and owner hours checked before mutation; `focus` validated (`pest|weed|nutrient|moisture|stand`) (`info-economy.ts` scout branch) | source-verified | pass |
| Reachable - soil test | `soil_test` accepts field, `samplingMode` (`standard|precision_grid`), acres and optional sampling conditions; `samplingConditionsArg` reads the published conditions key | source-verified | pass |
| Executed - soil test | `createSoilTestRecord` computes composites (`soilTestCompositeCount`), per-composite area, results, cost, and `availableAt` via `addSoilTestBusinessDays` (`src/farmbench/engine/soil-test.ts:360-430`) | source-verified | pass |
| Effective - turnaround | `soilTestResultAvailable(test, clock)` gates every consumer (imagery, VRA, lime work orders, observations) | source-verified | pass |
| Effective - nitrate credit | `settleSoilTestNitrateCredits` is called from the Night strip-trial settlement path and credits nitrate from available tests | source-verified | pass |
| Effective - interpolation | `interpolateSoilTestIdw` publishes grid points in the observe tool (`observe.ts:964`) | source-verified | pass |
| Executed - zones | `buildManagementZones` sorts samples by P and splits equal-acre quantile groups (max 6, default 3); `buildFieldZonesFromSamples`/`managementZonesToFieldZones` map them onto live `ZoneState` with `Z-01`-style ids (`field-zones.ts:314`, `soil-variable-rate.ts:407`) | source-verified | pass |
| Executed - prescriptions | `variableRatePrescription` derives per-zone P/K/N rates from soil values; `buildVariableRatePersistence` writes zones + prescription lines; `applyVariableRatePrescription` models controller faults (flow error, clogged zone, fallback map, lag) | source-verified | pass |
| Executed - apply | `variable_rate_apply` requires `zoneRates[]` (1..25), validates zone/product/positive rate, refuses a pending precision-grid test, checks prescriptions, persists approved plans with `prescriptionIds`, audits in `zoneApplicationLogs[]`, and redirects lime to `apply_lime` | source-verified | pass |
| Effective - fertilisation | per-zone `fertilise_field` consumes persisted VRA plans with catalog nutrient units and inventory; a plan without inventory still fails | source-verified | pass |
| Observable / recoverable | `NO_MANAGEMENT_ZONES` names `soil_test` with `samplingMode: precision_grid` (`imagery.ts:295`); VRA returns per-zone results; `get_value_of_information` lists scouting precision | source-verified | pass |
| Settled / durable | soil tests, zones and plans persist on field state; costs post once | source-verified | pass |

## Trace

- Public tools: `scout_field`, `scout_field_visit`, `soil_test`,
  `variable_rate_apply`, `fertilise_field`.
- Handler: `info-economy.ts` scout branch; `soil_test` in `field-work.ts`;
  `variableRateApply` (`observability-variable-rate.ts:20`).
- Engine mutation: `infoNetwork.scoutingHistory`, field `soilTests`,
  `managementZones`, `zones`, `prescriptions`, `zoneApplicationLogs`, ledger.
- Scheduler/Night: soil-test availability and nitrate credits; fertilisation work
  orders through the scheduler.
- Helpers (not tools): `buildManagementZones`, `variableRatePrescription`,
  `applyVariableRatePrescription`, `buildVariableRatePersistence`.
- Ledger/NAV: sampling/scouting fees to expense accounts; prescriptions are plans.

## Notes

- `variable_rate_apply` never settles lime; `apply_lime` is a priced,
  spreader-gated work order.
- A precision-grid test that is still pending blocks VRA planning for that field
  (`hasPendingGridTest`).
