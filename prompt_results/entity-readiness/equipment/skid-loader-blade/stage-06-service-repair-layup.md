# Stage 6 — Service, repair and lay-up (`skid_loader_blade`)

**Stage verdict:** Fully functional (generic machinery seams operate on the attachment's own condition/hours). Evidence `source-verified`; runtime `not re-probed`.

## Evidence matrix

| Claim | Exact source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| 100 h / 500 km service clocks | `engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS:208`, `#machineHoursUntilService:213-220`, `#MACHINE_SERVICE_DISTANCE_KM:515`, `#machineServiceOverdue:603-611` | source-verified | Effective | Pass |
| `schedule_maintenance` posts Night service | `tools/registry/machinery.ts#schedule_maintenance:1606-1669`; `engine/machinery-system.ts#runScheduledMaintenance:1678+` | source-verified | Executed | Pass |
| `repairQuoteCents`, parts delay, downtime | `engine/machinery.ts#repairQuoteCents:855-867`, `#repairPartsDelayDays:810-816`, `#repairDowntimeDays:824-852`; `tools/registry/machinery-repair.ts` | source-verified | Effective | Pass |
| Breakdown hazard and roll | `engine/machinery.ts#breakdownHazard:266-276`, `#rollBreakdown:340-357`; `machinery-system.ts:345-389` | source-verified | Effective | Pass |
| `lay_up_machine` / Night lay-up on own condition | `tools/registry/machinery-logistics.ts:1117+`; `engine/machinery-system.ts#applyMachineLayUp:1495+` | source-verified | Executed | Pass |

## Full trace

- **Public tool / schema:** `schedule_maintenance`, `repair_machine`, `lay_up_machine`, `draw_machine_from_layup`, `manage_shop`/`open_repair_job` (schemas in `input-schema-fallbacks.json`, hand-written for `lay_up_machine`).
- **Availability:** all phase M/A/E, no state predicate; due-service gate is state-derived (`SERVICE_NOT_DUE` on a fresh unit).
- **Handler / mutation:** repair quotes from `dealerRepairQuoteCents`/stable basis, stamps `readyTick`/`partsStatus`/`repairTimeDays`; `repairMachine` restores condition via `withRecomputedResale`; lay-up stamps `laidUp`/`layUpYearIndex` and charges storage prep.
- **Scheduler/Night:** `runScheduledMaintenance`, `applyMachineLayUp`, `applyMachineColdExposure` in the machinery system tick; `assertStateInvariants` validates lay-up structure references (`state/invariants.ts:538-552`).
- **Observation:** `get_machinery_status` reports `hoursUntilService`, `dueInKm`, `partsStatus`, `repairTimeDays`, `laidUp`; alerts name `repair_machine`, `manage_shop`, `unlay_machine`.
- **Ledger / NAV:** service/repair debits `repairs`, credits `cash`; NAV moves once through the recomputed resale basis.
- **Repeatability:** service resets hours/odometer; a second cycle can be scheduled after the interval.

## Finding references

- none for this stage; cold-start consequence is tracked at SLBLADE-006.
