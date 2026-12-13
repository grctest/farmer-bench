# Stage 12 - Profit, invariants and repeatability

Verdict: **Not established** (technical support partial, economics not established).

## Claim under test

Reconcile a fixed-seed 365-day year through purchase/lease, fuel, maintenance, repair, lay-up and
sale/auction, then receivables and NAV; repeat a second season to prove hours, condition and
service clock persist; prove guard paths fail safely; verify `assertStateInvariants` and
`scoreFarmRun` include the asset and its costs; report technical support and economics separately.

Seed `ut-audit-2026`, ruleset `realism_v1`, standard opening scenario, 365-day horizon. No run
was executed (source-only).

## Technical support

| Item | Evidence | Class |
|---|---|---|
| Machine state survives ticks | machine records in `FarmState.machinery`; Night passes read/write them (`machinery-system.ts` 679-690) | source-verified |
| Hours, condition, service clock persist across years | fields on `MachineState`; no year-boundary reset (`runScheduledMaintenance` resets clocks only on service, 2776-2782) | source-verified |
| Invariants include machinery | `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (machinery section) | source-verified |
| Scoring includes the asset | `src/farmbench/engine/scoring.ts` 814-816, 925, 984-1007; weights 0.75/1 at 1086/1118 | source-verified |
| Guard paths fail safely | stage 11 | source-verified |
| Second season repeatable | state persists; there is no year reset of condition/hours. Repeatability is structural (no run) | source-verified (structure) |

## Economics

- 75 hp T1 tractor: 2,800,000c new, 1,470,000c used, 63,000c/month lease, 0-day lead.
- Running cost: diesel at delivered price, 7 L/h; service 2% + 12,000c per 100 h.
- It produces no saleable output itself: value is the work it enables (power for T1 implements
  and `transport_machine`).
- Because used NAV mints ~861,000c below the asking price (UT-01) and service can raise NAV far
  more than it costs (UT-05), the economics are not trustworthy from source alone. No profit
  figure is claimed.

## Retained caveat

F-EQ-03 (UT-04): the 30 kph catalog rating governs switch travel only; field work is
implement-governed.
