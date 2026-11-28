# Stage 5 — Expiry and repeatability (`parasitic_wasp`)

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Class | Result |
|---|---|---|---|
| 25-day expiry | `beneficials.ts:78-87`, `:172` | source-verified | active iff `releasedYearIndex === clock.yearIndex` and `releasedDay ≤ day ≤ untilDay`, `untilDay = min(365, day+25)` |
| Strongest + floor | `beneficials.ts:353-367`, `:66` | source-verified | `max(0.4, 0.6)` → `0.600`; floor does not bind (informational) |
| Active-only cap | `beneficials.ts:137-143` | source-verified | expired rows do not consume cap |
| Tick persistence | `tick.ts#runTick` | source-verified | no beneficial mutation; `assertStateInvariants` runs |
| Year boundary | `beneficials.ts:83` | source-verified | prior-year releases inactive (winter kill) |
| Expired-row pruning | `beneficials.ts:189` | source-verified | `[...active, release]` (BEN-06) |

## Complete trace

`releaseBeneficials` stores window → `isActiveBeneficialRelease` filters each read → `beneficialSuppression` uses actives → `runTick` preserves list and validates → second season unblocked by active-only cap. No runtime probe.
