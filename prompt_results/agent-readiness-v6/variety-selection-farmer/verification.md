# Verification - variety-selection-farmer

## Method

- Current source first; design docs as context; prompt notes as leads.
- Traced registry -> schema -> validation -> dispatcher -> handler -> engine -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed** (no dispatcher run, no tests, no check chain, no provider; probe not authorized).
- Hypothetical run basis: seed `1`, `realism_v1`, default opening scenario, 365 days.

## Proved by source

| Claim | Class |
|---|---|
| Ranking input is crop/GDD/frost only | source-verified |
| Soil multiplier is applied after ranking and is order-preserving | source-verified |
| No ranking decision is persisted | source-verified |
| Refuge, cleanout, SKU and stewardship gates read planted evidence | source-verified |
| Plant auto-binds capacity with a queue fallback | source-verified |

## Not proved

- Dispatcher success of `get_variety_ranking`/`plant_field` (runtime).
- Yield difference between matched and mismatched varieties.
- Profitability of any variety strategy.

## Minimal probe (if later authorized)

Seed 1, realism ruleset: request rankings for the same crop on a class-A and a class-C field and diff the order. Current code returns the same order with scaled values; the fix should reorder.
