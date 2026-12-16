# Findings and fixes — frozen-ground-variance farmer

Source-verified; none runtime-probed.

## F-1 (Low) — the pure winter assessment accepts a caller variance boolean

- **Where:** `manureWinterSpreadAssessment` (`src/farmbench/engine/manure-application.ts:204`),
  parameter `emergencyDnrVariance?: boolean`.
- **What:** the live tool passes the state-derived `manureVarianceActive(...)` and echoes a
  caller boolean, so the agent path is safe. But the helper itself is public through the
  engine barrel, and any future caller that forwards a tool argument would honour a
  self-attested variance. The function cannot tell a regulator-issued variance from a
  literal `true`.
- **Fix:** change the parameter to an opaque stamp
  (`{ issuedYearIndex: number; kind: 'emergency_dnr_variance' } | undefined`) that only
  `manureVarianceActive` can produce, or accept `state` and derive it internally.
- **Why it matters:** the type currently makes the unsafe call as easy as the safe one.

## F-2 (Low) — stacked penalties are not itemised in the result

- **Where:** `apply_manure` efficacy accumulation (`src/farmbench/tools/registry/manure.ts:461-648`).
- **What:** the final `efficacyFactor` and warning strings are returned, but the per-cause
  factors are only implicit in the warnings. Two breaches (frozen + late incorporation) can
  compound to a quarter credit without a structured breakdown.
- **Fix:** return `efficacyComponents: [{cause, factor}]` alongside the total so an agent
  can see which breach cost it the most.

## Confirmed-strong behaviours

- The live path derives the DNR variance and the snow/frozen state from farm state; caller
  values are ignored and echoed.
- Setback and incorporation breaches reduce efficacy and record violations rather than
  silently passing.
- Credited nutrients are scaled by the accepted efficacy before reaching the soil.
- A breach leaves a valid state that the invariant hub accepts.
