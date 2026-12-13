# Stage 12 - Profit, invariants and repeatability

Verdict: **Not established** (technical support partial, economics not established).

## Claim under test

Reconcile a fixed-seed 365-day year through purchase/lease, fuel, maintenance, repair, lay-up and
sale/auction, then receivables and NAV; repeat a second season to prove hours, condition and
service clock persist; prove guard paths fail safely; verify invariants and scoring include the
asset and its costs; report technical support and economics separately.

Seed `rt150-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. No run
was executed (source-only).

## Technical support

| Item | Evidence | Class |
|---|---|---|
| State survives ticks | machine records in `FarmState.machinery`; Night passes (`machinery-system.ts` 679-690) | source-verified |
| Persistence across years | condition/hours/service fields have no year reset; only service resets the clocks (2776-2782) | source-verified |
| Invariants include machinery | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Scoring includes the asset | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007; weights 1086/1118 | source-verified |
| Guard paths fail safely | stage 11 | source-verified |
| Repeatable structure | no year reset of hours/condition; second season structurally repeats | source-verified (structure) |

## Economics

- 150 hp T2: 7,000,000c new, 3,675,000c used, 157,500c/month lease, 7-day lead.
- Running cost: 14 L/h diesel; service 2% + 12,000c per 100 h.
- It produces no saleable output: value is the work it enables.
- Used NAV basis and service NAV gain (RT1-01, RT1-05) make the economics untrustworthy from
  source alone. No profit figure is claimed.

## Retained caveat

F-EQ-03 (RT1-04): the 30 kph catalog rating governs switch travel only.
