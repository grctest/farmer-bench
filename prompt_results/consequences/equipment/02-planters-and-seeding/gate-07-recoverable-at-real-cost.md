# Gate 7 — Recoverable at real cost

Requirement: recalibration, cleaning, repair, parts, reseed/replant and replacement are reachable, bounded and charged once without free full-value restoration.

## Trace tuple

| Recovery | Public tool / call | Cost & bounding | Once-only mechanism | Evidence |
|---|---|---|---|---|
| Recalibrate planter | `calibrate_equipment` `{machineId, kind:'planter'}` | worker hours from `CALIBRATION_WORKER_HOURS.planter=1`; named worker pay or owner hours; stamps `calibrationDays.planter = dayOrdinal` | idempotent stamp overwrite; no cash double post | source-verified |
| Clean fouled planter | `clean_implement` `{machineId}` | `2500 c` repairs debit/cash credit + 1 worker hour; resets `foulingPct` to 0 | `lastCleanoutDay/Year` stamp; `IMPLEMENT_FOULED` gate at ≥0.5 | source-verified |
| Repair | `repair_machine` (dealer/yard, express) | `machineRepairQuote`: parts + labour from current resale basis; express +50%, 1 day faster; yard needs stocked spare-parts lot + 4 worker hours | `repairLedgerOnceKey` / `ALREADY_SETTLED`; `REPAIR_ALREADY_PENDING` while `readyTick` future; `repairResumeWorkOrderIds` | source-verified |
| Shop job | `manage_shop {action:'order'|'open'|'complete'}` | parts cost `SHOP_PARTS.costCents`, lead time; bay 4 h/job against `bayHours` | one open job per machine; `completeRepairJob` `ALREADY_CONTAINED` | source-verified |
| Routine service | `schedule_maintenance` → Night `runScheduledMaintenance` | `machineMaintenanceCostCents` (condition-gain quote); heals to condition 100, resets `lastServiceEngineHours`/`odometerKm`; insufficient cash defers with notice | `maintenanceScheduled` cleared; single Night debit | source-verified |
| Winter lay-up | `lay_up_machine` | `MACHINE_LAY_UP_COST_CENTS` (repairs/cash), requires covered shed capacity | `ALREADY_LAID_UP`; `layUpYearIndex`; `layUpThroughYearIndex` covers spring | source-verified |
| Unlay | `unlay_machine` / `draw_machine_from_layup` | `unlay_machine` charges storage-prep; `draw_machine_from_layup` free per its docstring, clears stamps without changing condition/resale | clears all lay-up stamps | source-verified |
| Reseed / replant | `plant_field` with `replant:true` after `REPLANT_REQUIRED` | consumes a second seed tranche and posts a second `seed` debit/inventory credit; bounded by `remainingSeasonGdd`/replant advice (no minted seed) | existing failed stand occupies field; `FIELD_OCCUPIED` prevents overwrite without replant flag | source-verified |
| Replacement cover | `shopAlerts` / `quoteCustomHireReplacement` | fee `coverDays*8500 + acres*900`; recorded-only | no lots/inventory minted | source-verified |
| Broken-row-unit mid-order | breakdown pauses order (`pauseWorkOrder`), `repair_machine` captures `repairResumeWorkOrderIds`, completion resumes exactly those | downtime from `repairDowntimeDays`; parts lead time `repairPartsDelayDays` | repair resume list rewritten each job | source-verified |

## Per asset

- `planter_8row`: full recovery chain bounded and paid. `calibrate_equipment` is the only fix for the 12% seed error; `clean_implement` only helps after a fouling baseline exists.
- `planter_16row`: same; T2 qualification is acquisition-side and cannot be bypassed by repairing.
- `potato_planter_4row`: same plus replant must stay inside the potato window; replant burns another seed tranche and still scores the late `calibratedPlantingYieldFactor`.

## Gate result

**Fully functional.** All paid recovery paths are reachable, bounded, and idempotent; no free full-value restoration was found. `clean_implement` is only effective once fouling has a baseline (finding F3, gate-limited).
