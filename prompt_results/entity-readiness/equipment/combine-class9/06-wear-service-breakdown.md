# Stage 6 — Wear, service and breakdown

**Stage verdict: Fully functional**

Persona seed `combine-c9-audit`, ruleset `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Service at 100 engine-hours or 500 km | `machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS = 100`, `#MACHINE_SERVICE_DISTANCE_KM = 500`, `#machineHoursUntilService`; `get_machinery_status` dueInKm | source-verified | Confirmed |
| Service priced at condition-gain repair quote, floored at NAV restored | `machinery.ts#machineMaintenanceCostCents` (253–262) | source-verified | Confirmed |
| `breakdownHazard = min(.25, .01 + .15 × ((100−condition)/100) × min(1,hours/10))` | `machinery.ts#breakdownHazard` (301–311) | source-verified | Confirmed |
| Hazard capped at .6 under neglect/cold | `machinery.ts#machineBreakdownProbability` (317–335) | source-verified | Confirmed |
| Breakdown sets `outOfService` + `readyTick`, pauses bound orders | `machinery-system.ts:484–509`, 541–549 | source-verified | Confirmed |
| `schedule_maintenance` is the actionable recovery | `tools/registry/machinery.ts#schedule_maintenance` (1612) | source-verified | Confirmed |
| 35-day replacement lead worsens breakdown | catalog `lead_time_days:35`; buy `LEAD_TIME_EXCEEDS_HORIZON` | source-verified | Confirmed |

## Complete trace

- **Public tool / schema.** `schedule_maintenance` (`machinery.ts:1612`, order 47, phase `M/A/E`), `get_machinery_status` (43) publishes `hoursUntilService`, `dueInHours`, `odometerKm`, `dueInKm`, `maintenanceScheduled`, `outOfService`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `repairResumeWorkOrderIds`. `manage_shop` (`shop.ts`) sequences parts/bay work.
- **Registration / availability.** Single registrations; service/repair gated on machine ownership and in-service state.
- **Handler / engine mutation.** `machineHoursUntilService = max(0, 100 − (engineHours − lastServiceEngineHours))`; `machineMaintenanceCostCents = max(dealerRepairQuoteCents(conditionGain), NAV uplift from condition→100)`. `applyMachineWear` advances `engineHours` and recomputes resale.
- **Scheduler / Night caller.** Night pass rolls `machineBreakdownProbability(breakdownHazard × PPE, {neglectUplift, coldRisk, inRegime})` per worked machine; on failure sets `outOfService: true`, `readyTick: readyTickAfterDays(clock.ticks, repairQuote.days)`, persists the repair vendor/parts status and a `WS-*` workshop id, and pauses the operating order. `applyMachineOdometer` runs unconditionally (F-EQ-02 resolved). `completeRepairJob` resumes exactly `repairResumeWorkOrderIds` (B489).
- **Persisted state / invariants.** `MachineState.engineHours`, `lastServiceEngineHours`, `odometerKm`, `outOfService`, `readyTick`, `repairResumeWorkOrderIds`; invariants bound readyTick/hours.
- **Observation / alert.** Status publishes service due and breakdown fields; scheduler emits work-order recovery alerts with enabling tool for the pause; `lat.md/machinery-labor.md` documents actionable breakdown-recovery alerts.
- **Ledger / NAV.** Maintenance debits the repairs/fuel account once via once-keyed ledgers (`repairLedgerOnceKey`, `postOnceKeyedLedgerEntry`); condition writes recompute resale from the stable basis so NAV cannot compound from a low base.
- **Rejection / rollback.** Grounded machine cannot be bound; a mid-order grounding pauses the order; an empty/out-of-service machine returns unchanged state.

## Note on "2 days (5 if condition <20)"

Current source prices breakdown downtime through `machineRepairQuote` → `repairDowntimeDays` (base 2 for ≤20 condition gain, +parts delay, −express/yard, floored at 1) rather than a literal `condition<20 → 5` branch. The behavioral intent — a short, priced downtime with `outOfService`/`readyTick` and a recovery tool — is present and source-wired; the exact 2-vs-5 literal is not found in current code. This is recorded as a documentation-level drift, not a functional finding.

Back to the [pack index](README.md).
