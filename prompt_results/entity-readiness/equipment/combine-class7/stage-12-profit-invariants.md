# Stage 12 - Profit, invariants and repeatability

Verdict: **Not established** (technical support partial, economics not established).

## Claim under test

Reconcile a fixed-seed year through purchase/lease, fuel, rotor and cracked-grain losses, rock
damage, maintenance, repair, lay-up and sale/auction, then graded bushels, receivables and NAV;
repeat a second season to prove hours, condition and the 365-day combine calibration clock persist;
prove guard paths fail safely; verify invariants and scoring include the asset and its losses.

Seed `c7-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. No run was
executed.

## Technical support

| Item | Evidence | Class |
|---|---|---|
| State survives ticks | machine records in `FarmState.machinery`; Night passes (`machinery-system.ts` 679-690) | source-verified |
| Combine calibration clock persists | `calibrationDays` on the machine; read at 1278-1279 | source-verified |
| Persistence across years | condition/hours/service fields have no year reset | source-verified |
| Invariants include machinery | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Scoring includes the asset | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007; weights 1086/1118 | source-verified |
| Guard paths fail safely | stage 11 | source-verified |
| Repeatable structure | no year reset of machine state | source-verified (structure) |

## Economics

- T1 combine: 9,500,000c new, 4,987,500c used, 213,750c/month lease, 14-day lead.
- Running cost: 32 L/h diesel; service 2% + 12,000c per 100 h; rotor/dock losses on graded bushels.
- Output is harvested grain, so unlike the tractors it has a direct revenue path - but the
  starting-instance NAV cliff (C7-05), used NAV basis (C7-01) and service NAV gain (C7-04) make
  the accounting untrustworthy from source alone. No profit figure is claimed.

## Retained caveat

None beyond the findings; the brief's 18% header mismatch is implemented and additionally refused at order creation.
