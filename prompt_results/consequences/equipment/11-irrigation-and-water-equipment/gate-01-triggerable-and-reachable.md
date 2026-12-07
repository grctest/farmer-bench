# Gate 1 — Triggerable and reachable

**Verdict: Pass (source-verified).** Every missed run, wrong rate, freeze, burst, right expiry and pump/structural failure has a public trigger.

| Field | Evidence |
|---|---|
| Public tool / schema | `irrigate_field`, `schedule_irrigation`, `schedule_fertigation`; `manage_water_ops` actions `frost,trough,heater,pivot,outlet,block,unblock,status,winterise`; `buy_water_right`; `test_well`; `set_field_setbacks`; `repair_burst_pipe`; `repair_infrastructure_asset`; `repair_structure` |
| Registration / availability | `waterToolEntries` (`tools/registry/water.ts:107`), `waterOpsToolEntries` (`tools/registry/water-operations.ts:83`), infrastructure entries (`tools/registry/infrastructure.ts:599`) |
| Handler | `assertIrrigationOrderGates` (`field-work-irrigation-gates.ts:32`) → `checkIrrigationFeasibility` (`water-rights.ts:640`) |
| Engine mutation | `applyIrrigateCompletion` (`water-rights.ts:1594`); `applyWinteriseCompletion` (`:1139`); `applyBurstToField` (`:1023`) |
| Scheduler / Night caller | Night agronomy (`agronomy-field-weather.ts:273`), `advanceWaterOpsNight` via `labor-system.ts:512` |
| Persisted state | `water.rights`, `water.wells`, `water.irrigationEvents`, `field.soil.waterMm`, `field.burstUntilDay`, `field.winterisedYearIndex` |
| Observation / alert | `IRRIGATION_CAPACITY_CLAMPED`, `PIVOT_UNIFORMITY`, `IRRIGATION_OVERAPPLICATION`, `WATER_CALLER_INPUT_IGNORED`, `BURST_PIPE`, `PIPE_BURST_ACTIVE` |
| Recovery action | `repair_burst_pipe`, `winterise_irrigation`, `servicePivot`, `repair_infrastructure_asset` |
| Buyer / disposal gate | `resolveDroughtOutlets` (advisory only — see Gate 8) |
| Ledger / NAV | `postLedgerEntry` utilities/cash (`:1930`) |
| Exact source symbol | `checkIrrigationFeasibility`, `applyIrrigateCompletion` |
| Evidence class | source-verified |

Missed irrigation is reachable by simply not calling the tool; wrong rate by any `mm`; freeze by skipping winterise; burst by the Night cold-snap predicate; right expiry by letting `expiresYearIndex` pass; pump failure by a failed infrastructure asset.
