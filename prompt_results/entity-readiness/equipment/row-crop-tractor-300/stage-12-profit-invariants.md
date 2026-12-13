# Stage 12 - Profit, invariants and repeatability

Verdict: **Not established** (technical support partial, economics not established).

## Claim under test

Reconcile a fixed-seed year through purchase/lease, fuel, maintenance, repair, lay-up and
sale/auction, then receivables and NAV; repeat a second season; prove guard paths fail safely;
verify invariants and scoring include the asset and costs; report technical support and economics
separately, noting the 21-day lead and 26 L/h burn.

Seed `rt300-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. No run
was executed.

## Technical support

| Item | Evidence | Class |
|---|---|---|
| State survives ticks | machine records in `FarmState.machinery`; Night passes (`machinery-system.ts` 679-690) | source-verified |
| Persistence across years | condition/hours/service fields have no year reset; service resets clocks (2776-2782) | source-verified |
| Invariants include machinery | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Scoring includes the asset | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007; weights 1086/1118 | source-verified |
| Guard paths fail safely | stage 11 | source-verified |
| Repeatable structure | no year reset of machine state | source-verified (structure) |

## Economics

- T3 300 hp: 16,000,000c new, 8,400,000c used, 360,000c/month lease, 21-day lead.
- Fuel: 26 L/h at the delivered diesel price; service 2% + 12,000c per 100 h.
- It produces no saleable output; value is the work it enables.
- The 21-day lead means an order placed late in the season is refused or arrives next year, so
  capital is idle; the used NAV basis and service NAV gain (RT3-01, RT3-05) make economics
  untrustworthy from source alone. No profit figure is claimed.

## Retained caveat

F-EQ-03 (RT3-04): the 30 kph catalog rating governs switch travel only.
