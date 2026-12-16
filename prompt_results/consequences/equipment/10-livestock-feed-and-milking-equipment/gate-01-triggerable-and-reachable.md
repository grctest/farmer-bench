# Gate 1 - Triggerable and reachable

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `buy_livestock`, `buy_machine`, `mix_tmr` (inputs.ts), `manage_livestock collect/milk`, `manage_dairy` (status/cool/treat/clean_spill/repair_fire), `calibrate_equipment`, `repair_machine`, `service_automation`, `refuel` |
| Registration/availability predicate | livestock/machinery/inputs domains; parlor and tank must be delivered and serviceable (`bulkTankServiceable`, `parlorLeaseExpired`); `mix_tmr` requires a delivered serviceable tmr_mixer |
| Handler | `tools/registry/inputs.ts#mix_tmr`; `dairy-operations.ts#dairyBootstrapPath`; `registry-livestock.ts` collect |
| Engine mutation | `dairy-operations.ts#dairyTankTick`, `#nextTankTempC`, `#milkAndBlock`, `#deriveMilkComponents`, `#milkGrade`; `livestock-ration.ts#evaluateRation` |
| Scheduler/Night caller | dairy Night tick; `labor-system.ts#runNightDomainPasses` |
| Persisted state | machine condition/hours/parlor stalls/vacuum/liner hours/tank litres/milk capacity, herd SCC/health, milk lot grade |
| Observation/alert | `bulkTankObservation`, `tankDumpNotice`, `herdHealthAlerts`, `herdWorkAlerts`, `get_machinery_status` |
| Recovery action | treat mastitis, cool, clean, repair, calibrate, service automation |
| Buyer/disposal gate | `milkOutletBlock` / processor gate |
| Ledger/NAV settlement | milk sale, dump/disposal, repair |
| Exact source symbol | `dairy-operations.ts#dairyBootstrapPath`; `tools/registry/inputs.ts#mix_tmr` |
| Evidence class | source-verified |

**Verdict: PASS for reachability, with the bootstrap-text defect F-10-01.**
