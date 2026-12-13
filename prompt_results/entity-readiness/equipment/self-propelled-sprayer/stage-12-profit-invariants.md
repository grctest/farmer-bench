# Stage 12 - Profit, invariants and repeatability

Verdict: **Not established** (technical support partial, economics not established).

## Claim under test

Reconcile a fixed-seed year through purchase/lease, fuel, chemical waste, maintenance, repair,
lay-up and sale/auction, then receivables and NAV; repeat a second season to prove hours, condition
and the 180-day calibration clock persist; prove guard paths fail safely; verify invariants and
scoring include the asset and costs; report technical support and economics separately.

Seed `sp-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. No run was
executed.

## Technical support

| Item | Evidence | Class |
|---|---|---|
| State survives ticks | machine records in `FarmState.machinery`; Night passes (`machinery-system.ts` 679-690) | source-verified |
| Calibration clock persists | `calibrationDays` on the machine; overdue read at 1278-1279 | source-verified |
| Persistence across years | condition/hours/service fields have no year reset | source-verified |
| Invariants include machinery | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Scoring includes the asset | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007; weights 1086/1118 | source-verified |
| Guard paths fail safely | stage 11 | source-verified |
| Repeatable structure | no year reset of machine state | source-verified (structure) |

## Economics

- T3 sprayer: 14,000,000c new, 7,350,000c used, 315,000c/month lease, 35-day lead.
- Running cost: 12 L/h diesel; service 2% + 12,000c per 100 h; overdue calibration chemical waste.
- It produces no saleable output; value is timely legal crop protection.
- The 35-day lead means ordering late is refused or delays a whole spray window; the used NAV
  basis and service NAV gain (SP-01, SP-08) make economics untrustworthy from source alone. No
  profit figure is claimed.

## Retained caveats

F-EQ-03 (SP-04) and RTK-OVERLAP (SP-05) remain open.
