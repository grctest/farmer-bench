# Gate 03 — Progressive and bounded

Wear, hazard, exposure loss, and debt grow under published clamps with integer cents and no instant reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Service interval | 100-hour interval clamp | src/farmbench/engine/machinery.ts#MACHINE_SERVICE_INTERVAL_HOURS |
| Distance interval | 500 km interval clamp | src/farmbench/engine/machinery.ts#MACHINE_SERVICE_DISTANCE_KM |
| Hazard bound | hazard capped, standalone cap 0.25 | src/farmbench/engine/machinery.ts#breakdownHazard |
| Cold loss bound | exposure loss percentage clamped | src/farmbench/engine/machinery.ts#machineColdExposureLossPct |
| Parts delay | delay days from stock plus peak season | src/farmbench/engine/machinery.ts#repairPartsDelayDays |
| Downtime | calendar downtime consumed by repair | src/farmbench/engine/machinery.ts#repairDowntimeDays |
| Debt cap | 53-week yearly accrual cap | src/farmbench/engine/finance-upkeep.ts#UPKEEP_DEFERRED_ACCRUAL_WEEKS_PER_YEAR_CAP |
| Integer cents | quotes and settlements in integer cents | src/farmbench/engine/machinery.ts#repairQuoteCents |
| No reset | repair gains bounded, never full restore free | src/farmbench/engine/machinery.ts#repairMachine |
| Ledger balance | every posting asserted balanced | src/farmbench/engine/ledger.ts#assertLedgerBalanced |

Verdict: Pass

Evidence class: source-verified
