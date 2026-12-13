# Stage 7 - Repair and parts

Verdict: **Fully functional** (source-verified).

## Claim under test

`repair_machine` quotes through `repairQuoteCents`/`repairNetNavCents`; downtime 2 or 4 days plus
parts 0/5/2, -1 express, -1 yard, floor 1; express 1.5x; yard half cash plus a stocked part and a
skill >= 0.5 worker for 4 crew-hours; NAV debits once.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cash quote / express | `src/farmbench/engine/machinery.ts#repairQuoteCents` (1078-1096), `#REPAIR_EXPRESS_MULTIPLIER` (1030) | source-verified |
| Net NAV | `#repairNetNavCents` (1135-1145) | source-verified |
| Downtime | `#repairDowntimeDays` (1047-1076) | source-verified |
| Parts delay | `#repairPartsDelayDays` (1033-1040), `#isPeakRepairSeason` (1042-1045) - harvest days 270-310 are peak | source-verified |
| Yard gates | `src/farmbench/tools/registry/machinery-repair.ts` 145-260; `#machineRepairQuote` (1180-1238) | source-verified |
| Resume list | `#pausedWorkOrderIdsForMachine` (1239-1254); tool 301-315 | source-verified |
| One posting | `partsCents + labourCents`; tool 428-489 | source-verified |

## Notes

No defect found. A harvest-season breakdown lands in the peak window, so parts delay is 5 days unless stocked - an economically meaningful but published mechanic.
