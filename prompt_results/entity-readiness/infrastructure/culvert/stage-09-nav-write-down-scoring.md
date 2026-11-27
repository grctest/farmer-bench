# Stage 09 — NAV, write-down and scoring

**Verdict: Partial — NAV bucket live; two pricers (CUL-05).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| NAV bucket once | `scoring.ts#computeDetailedNav:557-565`, `engine/scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48` | Basis × bounded condition, minus repair cost if failed; added to `structures` once; exposed at `scoring.ts:626,725` | S |
| Write-down authority | `applyStructureWeatherDamage` lowers condition (`infrastructure-assets.ts:822-830`); scoring reads condition | Single condition authority; live storm cannot reach assets (CUL-01) | S |
| Restore on repair | repair sets condition 100/`failed:false` | NAV recovers once | S |
| Divergent pricers | `infrastructure-service.ts#infrastructureAssetNavCents:299-305` (failed→0 condition) vs scoring helper (condition minus repair cost) | Only scoring helper live | S |

## Complete trace

- **Engine / Night caller**: Night failure changes condition; scoring read changes NAV.
- **Observation / alert**: `get_nav_breakdown`; optional audit bucket in `runner/results.ts:97`.
- **Persistence / invariants**: `assertNavBreakdownReconciles`, `assertStateInvariants`.
- **Fix CUL-05 (Low)**: delegate the service helper to the scoring helper or delete it and update re-exports (`infrastructure-assets.ts:13,30`).
- **Positive regression**: failed culvert NAV = max(0, round(basis×condition/100) − repairCost) in both helpers after alignment.
- **Negative regression**: absent seam contributes zero in both NAV bases.
- **Evidence class**: S/CA; no runtime probe.
