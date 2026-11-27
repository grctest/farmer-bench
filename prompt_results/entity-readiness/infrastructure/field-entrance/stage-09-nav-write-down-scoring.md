# Stage 09 — NAV, write-down and scoring

**Verdict: Partial — NAV bucket live; two pricers (ENT-05).**

## Evidence matrix

| Claim | Source symbol | Current source behavior | Class |
|---|---|---|---|
| NAV bucket once | `scoring.ts#computeDetailedNav:557-565`, `scoring-nav-helpers.ts#infrastructureAssetNavValueCents:35-48` | Basis × condition − repairCost if failed; added to `structures` once; audit bucket at `scoring.ts:626,725` | S |
| Write-down authority | `applyStructureWeatherDamage` lowers condition (`infrastructure-assets.ts:822-830`); scoring reads it | Single condition authority; live storm unreachable (ENT-01) | S |
| Restore on repair | repair sets 100/`failed:false` | NAV recovers once | S |
| Divergent pricers | `infrastructure-service.ts#infrastructureAssetNavCents:299-305` vs scoring helper | Only scoring helper live | S |

## Complete trace

- **Engine / Night**: Night failure changes condition → NAV read changes.
- **Observation / alert**: `get_nav_breakdown`; optional audit bucket `runner/results.ts:97`.
- **Persistence / invariants**: `assertNavBreakdownReconciles`, `assertStateInvariants`.
- **Fix ENT-05 (Low)**: delegate the service helper to the scoring helper or delete it plus re-exports (`infrastructure-assets.ts:13,30`).
- **Positive regression**: failed entrance NAV = max(0, round(basis×condition/100) − repairCost) in both helpers after alignment.
- **Negative regression**: absent seam → zero in both NAV bases.
- **Evidence class**: S/CA; no runtime probe.
