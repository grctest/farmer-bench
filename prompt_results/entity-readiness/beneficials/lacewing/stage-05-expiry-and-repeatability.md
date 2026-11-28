# Stage 5 — Expiry and repeatability (`lacewing`)

**Verdict: Fully functional (source-verified).** The 35-day window expires deterministically, the floor is a `Math.max` floor (not a cap), and the list persists across a tick; year-boundary winter-kill is by design.

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| Deterministic 35-day expiry | `beneficials.ts:78-87#isActiveBeneficialRelease`, `:172` | source-verified | active iff same `yearIndex`, `releasedDay ≤ day ≤ untilDay`, `untilDay = min(365, day+35)` |
| Strongest active + floor | `beneficials.ts:353-367`, `:66` | source-verified | `Math.max(0.4, 1−efficacy)`; for `0.30` → `0.700`; floor does not bind for this entity (informational, not a defect) |
| Cap on active only | `beneficials.ts:137-143` | source-verified | expired rows do not consume the six-release cap |
| Persist across tick | `tick.ts#runTick` (no beneficial mutation) | source-verified | `runTick` advances clock, runs systems, calls `assertStateInvariants`; release list untouched |
| Year boundary | `beneficials.ts:83` | source-verified | `releasedYearIndex === clock.yearIndex` → prior-year releases inactive (winter kill) |
| Expired-row retention | `beneficials.ts:189` | source-verified | next release writes `[...active, release]`, pruning expired rows (BEN-06) |

## Complete trace

`releaseBeneficials` stores `untilDay = day+35` → each tick `isActiveBeneficialRelease` filters on clock → `beneficialSuppression` reads only active rows → `runTick` leaves `field.beneficials` intact and checks invariants → next-year reads see no active release. No runtime probe; expiry is deterministic source arithmetic.
