# Verification - compaction-trafficability-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| The work-order booking gate shares one trafficability predicate with the override | source-verified |
| Contractor/coop paths check trafficability independently | source-verified |
| Tile blowout is applied at Night with a notice | source-verified |
| Compaction uplift is a state increment priced only by real operation settlement | source-verified |
| Work windows advance at Night from the labor system | source-verified |

## Not proved

- Dispatcher success of the override path (runtime).
- Yield loss avoided by waiting on a seed.
- Profitability of tile drainage within the horizon.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: on a saturated field, book a spray order with and without `trafficOverride`, and a contractor till. Record refusals, mud wear/fuel and compaction before/after.
