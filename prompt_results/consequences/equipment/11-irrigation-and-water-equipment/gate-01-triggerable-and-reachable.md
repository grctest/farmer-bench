# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `irrigate_field`, `schedule_irrigation`, `schedule_fertigation`, `manage_water_ops` (frost/trough/pivot/drainage/status), `repair_burst_pipe`, `repair_infrastructure_asset`, `repair_structure`, `set_variable_irrigation`, `buy_water_right`, `test_well`, `buy_machine`, `activate_work_order` |
| Registration/availability predicate | field_work/machinery/water/operations domains; `field-work-irrigation-gates.ts#assertIrrigationOrderGates` (rights, setback, burst, pump); `machineCapabilityVerdict` for the pivot |
| Handler | `tools/registry/water.ts#waterToolEntries`; `water-operations.ts#waterOpsToolEntries`; `field-work.ts` |
| Engine mutation | `water-rights.ts#applyIrrigateCompletion`, `#applyBurstToField`, `#clearBurstFromField`, `#resolveWaterCallerInput`; `water-operations.ts#advanceWaterOpsNight` |
| Scheduler/Night caller | `scheduler/index.ts#createSchedulerSystem`; water-ops Night pass |
| Persisted state | water rights (used ML, expiry), field moisture, pivot uniformity, burst stamp, frost guard, trough records, sensor drift, runoff stamps |
| Observation/alert | `waterSystemStatus`, `winterisationStatus`, `burstPipeOutcome`, `waterOpsAlerts`, infrastructure notices |
| Recovery action | irrigate, winterise, service pivot, repair burst, repair well/pump, trough heater |
| Buyer/disposal gate | crop lot grade, structure resale |
| Ledger/NAV settlement | water/energy cost, repair, crop NAV |
| Exact source symbol | `water-rights.ts#checkIrrigationFeasibility` |
| Evidence class | source-verified |

**Verdict: PASS.** The water_system and well/pump seams are opening; the pivot must be bought.
