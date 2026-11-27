# Stage 6 — Service, repair and lay-up (`skid_loader_bucket`)

**Stage verdict: Functional (source-verified; no runtime probe).**

## Full trace

| Gate | Evidence |
|---|---|
| Tools | `schedule_maintenance` (`registry/machinery.ts:1630+`), `repair_machine` / express / yard / dealer paths (`registry/machinery-repair.ts#repairToolEntries`), `lay_up_machine` (`registry/machinery-logistics.ts:1117+`), `draw_machine_from_layup` (`:1474+`). |
| Schema | Generated closed schemas with `machineId` and repair options; `repairToolEntries` exposes full/express/yard variants. |
| Engine | 100-hour service interval (`machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS`, `:208`), 500 km distance interval (`#MACHINE_SERVICE_DISTANCE_KM`, `:515`), `machineServiceOverdue` (`:603-611`), `repairQuoteCents`/`repairDowntimeDays`/`repairPartsDelayDays` (`:810-867`), `breakdownHazard` (`:266-276`), `coldStartFailureRisk` (`:1307-1313`). |
| Scheduler/Night | `runScheduledMaintenance` debits the published service fee and resets clocks (`machinery-system.ts:1724+`); `applyMachineLayUp` charges 8,500¢ and stamps `laidUp` at Night (`machinery-system.ts:1541-1624`, `MACHINE_LAY_UP_COST_CENTS` `:1455`). |
| Persisted state/invariants | `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `partsStatus`, `laidUp`, `layUpYearIndex` per machine; lay-up references a valid structure (`invariants.ts:577-589`). |
| Observation/alert | `get_machinery_status` publishes `hoursUntilService`, `dueInKm`, `readyTick`, `partsStatus`, `repairTimeDays`, `laidUp`, `coldStartRiskPct`; alerts name `repair_machine`, `activate_work_order`. |
| Ledger/NAV | Service and repair post balanced `repairs`/`cash` legs; repair restores condition via `withRecomputedResale`, so NAV moves once. |
| Exact symbols | `machinery.ts#machineHoursUntilService`, `#repairQuoteCents`, `#breakdownHazard`, `#coldStartFailureRisk`; `machinery-system.ts#runScheduledMaintenance`, `#applyMachineLayUp`. |

## Evidence matrix

| Claim | Evidence class | Result |
|---|---|---|
| 100 h / 500 km service clock on the attachment's own hours | source-verified | Helpers read the machine record; purchase/lease stamp `engineHours` and `lastServiceEngineHours` independently per machine. |
| `repairQuoteCents` and parts delays | source-verified | `repairQuoteCents` scales from the supplied resale basis and applies the 1.5× express premium; `dealerRepairQuoteCents` supplies the condition-scaled resale basis (`machinery.ts:855-885`). Documentation says "full-condition basis" — see SLB-05 (Low, doc drift, listed in findings). |
| `coldStartFailureRisk` applies | source-verified | Night machinery pass computes cold risk only for machines in the fuel regime (bucket has a stamped tank), freezing-day driven; summer diesel gives 0.25 in freezing weather (`machinery-system.ts:316-320`). |
| `lay_up_machine` / `applyMachineLayUp` | source-verified | Tool sets `layUpRequested` and posts the fee; Night helper performs the actual lay-up; the machine cannot be bound while laid up (`machine-capability.ts:489-503`). |

**Findings:** SLB-05 (Low, basis/documentation drift). **Regressions:** positive — a bucket at 101 h is overdue, service resets to 100 h, and repair restores condition without compounding NAV; negative — an overdue/unrepaired bucket is grounded and its work order pauses with `repair_machine` named.
