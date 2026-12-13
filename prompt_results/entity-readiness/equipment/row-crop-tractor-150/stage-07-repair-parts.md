# Stage 7 - Repair and parts

Verdict: **Fully functional** (source-verified).

## Claim under test

`repair_machine` quotes through `repairQuoteCents`/`repairNetNavCents`; downtime is 2 or 4 days
plus parts 0/5/2, -1 express, -1 yard, floor 1; express 1.5x; yard is half cash plus a stocked
spare-parts lot and a skill >= 0.5 worker for 4 crew-hours; NAV debits the true cost once.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cash quote + express 1.5x | `src/farmbench/engine/machinery.ts#repairQuoteCents` (1078-1096), `#REPAIR_EXPRESS_MULTIPLIER` (1030) | source-verified |
| Net NAV | `#repairNetNavCents` (1135-1145) | source-verified |
| Downtime | `#repairDowntimeDays` (1047-1076) | source-verified |
| Parts 0/5/2 | `#repairPartsDelayDays` (1033-1040), `#isPeakRepairSeason` (1042-1045) | source-verified |
| Yard split + gates | `src/farmbench/tools/registry/machinery-repair.ts` 145-260; `#machineRepairQuote` (1180-1238) | source-verified |
| Resume list persisted | `#pausedWorkOrderIdsForMachine` (1239-1254); tool 301-315 | source-verified |
| One posting | quote record `partsCents + labourCents`; tool 428-489 | source-verified |

## Notes

The published quote and the posted debit are one record (`MachineRepairQuote`), so there is no
quote/posting divergence. A yard repair is refused without a stocked part or a skilled worker.
