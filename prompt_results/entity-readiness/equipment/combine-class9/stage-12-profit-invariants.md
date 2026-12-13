# Stage 12 - Profit, invariants and repeatability

Verdict: **Not established** (technical support partial, economics not established).

## Claim under test

Reconcile a fixed-seed year through purchase/lease, fuel, rotor and cracked-grain losses, rock
damage, maintenance, repair, lay-up and sale/auction, then graded bushels, receivables and NAV;
repeat a second season to prove hours, condition and the 365-day calibration clock persist; prove
guard paths fail safely; verify invariants and scoring include the asset and its losses; note the
35-day lead and 45 L/h burn.

Seed `c9-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. No run was
executed.

## Technical support

| Item | Evidence | Class |
|---|---|---|
| State survives ticks | machine records in `FarmState.machinery`; Night passes (`machinery-system.ts` 679-690) | source-verified |
| Calibration clock persists | `calibrationDays` on the machine | source-verified |
| Persistence across years | condition/hours/service fields have no year reset | source-verified |
| Invariants include machinery | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Scoring includes the asset | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007; weights 1086/1118 | source-verified |
| Guard paths fail safely | stage 11 | source-verified |
| Repeatable structure | no year reset of machine state | source-verified (structure) |

## Economics

- T2 combine: 24,000,000c new, 12,600,000c used, 540,000c/month lease, 35-day lead, not in the starting fleet.
- Running cost: 45 L/h diesel; service 2% + 12,000c per 100 h; rotor/dock losses on graded bushels.
- Output is harvested grain, so there is a direct revenue path; but the used NAV basis (C9-01) and
  service NAV gain (C9-04) make the accounting untrustworthy from source alone. The 35-day lead
  also means the acquisition must precede harvest by more than a month. No profit figure is claimed.
