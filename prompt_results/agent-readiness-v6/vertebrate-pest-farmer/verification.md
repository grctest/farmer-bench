# Verification - vertebrate-pest-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| Damage applies only once `field.wildlife` exists | source-verified |
| Scouting creates that seam and charges a fee | source-verified |
| Observed pressure is a bounded noisy estimate of hidden pressure | source-verified |
| Controls prune, cap and post cost once, and can enforce payback | source-verified |
| Crop-damage complaints route through the community Night settlement | source-verified |

## Not proved

- Dispatcher success of scouting/installation (runtime).
- Magnitude of the activation effect on a seed.
- Profitability of vertebrate control.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: two identical fields, scout one only, plant both, and compare quality/yield at harvest. Current code should show the scouted field losing yield that the unscouted field keeps.
