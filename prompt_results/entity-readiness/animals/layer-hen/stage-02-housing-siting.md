# Stage 2 — Housing and siting: best and worst (layer)

Intent: range earns the 1.12 egg premium; overcrowding/stale bedding/predation visibly reduce output.

## Evidence matrix

| Claim | Class | Evidence |
|---|---|---|
| 1.12 range premium | runtime-probed + source-verified | `housing.ts#HOUSING_GUIDE_MATRIX` freerange `eggPremiumMultiplier:1.12` (`:185`) vs confinement 1 (`:201`); `eggPremiumMultiplierFor:288-290`; sale path `registry-livestock-sales.ts#eggHousingPremiumMultiplier:244-256` derives kind from `state.housings`/herd housing; caller-supplied `eggPremium`/`eggPremiumPct` are in `ignoredArgs` (`:377-378`). Probe: `eggPremiumMultiplierFor('freerange')=1.12`, `confinement=1`. |
| Housing caps live | source-verified | `HERD_HOUSING_CAPS.layer=1500`; consumed by tick/welfare denominators; `divergentHerdCapacitySpecies` keeps buy/tick maps aligned. |
| Predation risk live | source-verified | `predation.ts#predationRisk:364`, consumed at `:628` and surfaced via `predationRiskView:440-447` → `tools/registry/predation.ts:126`; observation band at `observe-views.ts:2205`. |
| Stale bedding penalty live | source-verified | `care.ts#beddingStalenessPenaltyPerDay:337-343` (0.25/day past 7 days) consumed by `livestock-tick.ts:514-520`; `livestock-husbandry.ts#winterBeddingShortfall:729-749` consumed at `:554-566`. |

## Works
Range vs confinement is a state-derived economic difference; bedding older than 7 days costs health, not just a notice. Predation is observable.

## Broken / missing
Housing capacity and premium are not shown by a dedicated pre-purchase tool; the agent must read `get_observation` housing fields. No dispatcher probe was run, so reachability of the range-housing setup is **not re-probed**.

## Fix
Add `housingOptions` to `buildObservation` with cap, premium and predation band for the selected site.

**Regression:** positive range flock premium 1.12; negative confinement flock premium 1.0 and stale bedding >7 days applies 0.25 health/day.
