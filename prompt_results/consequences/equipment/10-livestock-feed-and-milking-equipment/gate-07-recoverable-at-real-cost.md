# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | `calibrate_equipment` (kind), `repair_machine` (conditionGain, vendor, express), `schedule_maintenance`, `manage_dairy service_cooler/cool_tank/treat_mastitis/clean_spill/repair_fire/bind_tank`, `manage_livestock milk_screen/clean_incident`, `run_herd_diagnostic`, `call_vet` (livestock), `draw_machine_from_layup`, `refuel`. |
| Registration and availability predicate | Calibration kind must apply to the machine (bulk_tank -> thermostat, tmr_mixer -> tmr_mixer, milking_parlor -> milking_parlor); repair refuses a machine already in downtime; cooler tools need a dairy herd; CIP needs a live matching incident. |
| Handler | `machinery-logistics.ts#calibrateToolEntry`; `machinery-repair.ts#repair_machine`; `animal-care.ts#manage_dairy`; `herd-health.ts#run_herd_diagnostic`. |
| Engine mutation | Calibration stamps `calibrationDays[kind]` (and resets parlor `vacuumKpa`/`linerHours`). Repair heals condition once, sets `outOfService/readyTick` for downtime. Service cooler writes `herd.cooler.capacityCPerTick/working/lastService*`. Cool tank writes `tankTempC = 3`. Treat mastitis zeroes cases, clamps SCC to <=80, appends a treatment with withdrawal. CIP consumes 25% of incident severity and appends history. |
| Scheduler/Night caller | Repair downtime completes in the machinery Night pass (`completeReadyRepairs`); cooler capacity is read by the livestock Night tick; withdrawal is read by the sale gates. |
| Persisted state | Calibration stamps, condition, readyTick, cooler, SCC/mastitis, treatments, incident severity/history. |
| Observation/alert | Receipts in tool data; `get_dairy_status` after the action; withdrawal countdown in herd detail. |
| Recovery action | The actions above. |
| Buyer/disposal outlet | Treated milk is blocked by withdrawal until it lapses; repaired machines can be sold afterwards. |
| Ledger/NAV settlement | Calibration accrues worker pay through `updateWorkerDay`/labour (owner default unpriced); repair posts `repairs` debit / cash credit once; cooler service 4,500c; cool 900c; mastitis vet visit 8,000c; CIP 600c/point; product-spill cleanup 600c/point. Once keys cover repair, mastitis per phase, CIP per phase and product spill per source. |
| Exact source symbol | `src/farmbench/tools/registry/machinery-logistics.ts#calibrateToolEntry`; `src/farmbench/tools/registry/machinery-repair.ts#repair_machine`; `src/farmbench/tools/registry/animal-care.ts#manage_dairy`. |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

Implemented and charged once: calibration hours, paid repair with downtime, cooler service/cool-down, mastitis treatment plus withdrawal, CIP, product-spill cleanup, health diagnostics, lay-up/draw.

Reasons this is not a full pass:

- **Parlor breakdown recovers for free.** `machinery-system.ts#completeReadyRepairs` clears `outOfService` when `readyTick` elapses without any cash, and `repair_machine` refuses before then (`REPAIR_ALREADY_PENDING`). The "repair_machine" alert therefore cannot be followed while it is shown, and the real cost of a breakdown is downtime only. FB-10-11.
- **Full tank dump.** The paid recovery path is `cool_tank`/`service_cooler`, but the Night dump itself books a P&L-neutral "loss" (FB-10-07), so the dump is not a real economic cost beyond lost future sales.
- **Refused milk disposal** is quoted at 2,500c but never charged (FB-10-10).
- **TMR mixer** has no breakdown to recover from (FB-10-05).

History is preserved: repair keeps engine hours/service clocks, treatment records stay, incidents keep a bounded history, and calibration does not erase wear.
