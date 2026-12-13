# Stage 7 - Repair and parts

Verdict: **Fully functional** (source-verified).

## Claim under test

`repair_machine` quotes through `repairQuoteCents` and `repairNetNavCents`; downtime is 2 or 4
days plus a parts delay of 0 in stock / 5 at peak / 2 otherwise, -1 express and -1 yard, floored
at 1; express costs 1.5x; yard repair costs half the cash quote and needs a spare-parts lot plus a
worker of skill >= 0.5 for 4 crew-hours; NAV debits the true cost once.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Cash quote | `src/farmbench/engine/machinery.ts#repairQuoteCents` (1078-1096): `round(resale * gain / 100)`, express x1.5 (`REPAIR_EXPRESS_MULTIPLIER` 1030) | source-verified |
| NAV delta | `#repairNetNavCents` (1135-1145) = value gain - cost | source-verified |
| Downtime | `#repairDowntimeDays` (1047-1076): base 2 (gain <= 20) or 4 + parts delay - express - yard, floor 1 | source-verified |
| Parts delay 0/5/2 | `#repairPartsDelayDays` (1033-1040), `#isPeakRepairSeason` (1042-1045) | source-verified |
| Yard half cash + stocked parts + skill gate | `repair_machine` (`src/farmbench/tools/registry/machinery-repair.ts`) 177-190, 246-260; `#machineRepairQuote` (1180-1238) labour half, parts leg | source-verified |
| Resume paused orders from persisted list | `#pausedWorkOrderIdsForMachine` (1239-1254); tool 301-315 | source-verified |
| One posting | `machineRepairQuote.totalCents = partsCents + labourCents`; tool posts exactly that (428-489) | source-verified |

## Trace

- Tool: `repair_machine` (`machinery-repair.ts` 55), phase-gated machinery tool.
- Handler -> engine: `machineRepairQuote` -> `repairMachine`/`withRecomputedResale` -> condition and
  resale; `outOfService` and `readyTick` stamped with the downtime.
- Persisted state/invariants: machine condition, `partsStatus`, `repairResumeWorkOrderIds`;
  machinery invariants in `assertStateInvariants`.
- Observation: `get_machinery_status` publishes the quote fields (`repairTimeDays`,
  `repairVendor`, `partsStatus`).
- Ledger/NAV: repairs debit (parts inventory credit for yard); NAV moves via the resale basis.

## Notes

No defect found in the repair arithmetic: the quote shown and the debit posted are one record, and
a yard repair cannot be taken without a stocked part and a skilled worker.
