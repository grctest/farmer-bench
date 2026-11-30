# Gate 1 — Triggerable and reachable (irrigation/water)

Public irrigation, winterization, maintenance, infrastructure and Night paths reach every missed run, wrong rate, freeze, burst, right expiry and pump/structural failure; helper-only paths were not counted.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | `irrigate` runs; `winterise_irrigation`; `walkPivotInspection`; `servicePivot`; `buy_water_right`; `test_well`; `manage_water_ops` (`manage_water`); `repair_infrastructure_asset`; `repair_structure`; `set_field_setbacks` | `src/farmbench/tools/registry/water.ts#waterToolEntries` (`get_water_status`, `buy_water_right`, `test_well`, `set_field_setbacks`), `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries` (`manage_water_ops`), `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` |
| Registration/availability predicate | `checkIrrigationFeasibility` with `NO_WATER_RIGHT_CODE` / `WATER_RIGHT_EXPIRED_CODE`; `parcelSupportsIrrigation`; `pipeBurstIrrigationGate` with `PIPE_BURST_IRRIGATION_CODE`; capability gates `irrigate_run` / `winterise_irrigation` | `src/farmbench/engine/water-rights.ts#checkIrrigationFeasibility`, `#NO_WATER_RIGHT_CODE`, `#WATER_RIGHT_EXPIRED_CODE`, `#parcelSupportsIrrigation`, `#pipeBurstIrrigationGate`, `#PIPE_BURST_IRRIGATION_CODE`, `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` |
| Handler | Irrigate/winterise completion writers; burst apply/clear writers | `src/farmbench/engine/water-rights.ts#applyIrrigateCompletion`, `#applyWinteriseCompletion`, `#applyBurstToField`, `#clearBurstFromField`, `src/farmbench/engine/crop-completion.ts` |
| Engine mutation | Field water/soil moisture, energy use, winterisation and burst state | `src/farmbench/engine/water-rights.ts#irrigationVolumeLitres`, `#irrigationEnergyKwh`, `#irrigationEnergyCostCents`, `#burstPipeOutcome` |
| Scheduler/Night caller | `advanceWaterOpsNight` (water ops Night pass); order-gate enforcement before binding | `src/farmbench/engine/water-operations.ts#advanceWaterOpsNight`, `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates` |
| Persisted state | Field water/soil moisture; water-right/well capacity/annual use; water-system condition; pump/infrastructure condition; drought state | `src/farmbench/engine/water-rights.ts#wellCapacityMm`, `#DEFAULT_WELL_FLOW_LPM`, `src/farmbench/engine/water-operations.ts#waterSystemStatus` |
| Observation/alert | Irrigate-gate refusals; `winterisationStatus`; `burstPipeOutcome`; `waterOpsAlerts` | `src/farmbench/engine/water-rights.ts#winterisationStatus`, `#burstPipeOutcome`, `src/farmbench/engine/water-operations.ts#waterOpsAlerts` |
| Recovery action | Irrigation run, winterization, pivot/well/pump repair, burst repair, drainage, trough heat | `src/farmbench/engine/water-operations.ts#servicePivot`, `src/farmbench/engine/water-rights.ts#clearBurstFromField` |
| Buyer/disposal gate | N/A for triggering; refusal/expiry codes block the run before value moves | `src/farmbench/engine/water-rights.ts#NO_WATER_RIGHT_CODE` |
| Ledger/NAV settlement | Water/energy/rights/repair post via ledger into NAV | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav` |

MISSING — contamination trigger caller; MISSING — fire trigger caller. Recorded as F-W1/F-W2.

Verdict: **Fully functional**

Evidence class: source-verified (catalog rows: committed-artifact)
