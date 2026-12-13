# Stage 12 - Profit, invariants and repeatability

**Verdict: economic viability not established (source effect is a loss); technical support partial.** No run (not authorised).

## Fixed setup (recorded, not run)

seed `42`, ruleset `realism_v1`, opening scenario `standard diversified farm`, horizon `365` days.

## Economic arithmetic (source-derived, cents)

| Item | Per year | Source |
|---|---|---|
| Capital | -4,000,000 once | `automation-profiles.ts:93` |
| Annual maintenance | -240,000 | `automation-assets.ts:469-527` |
| Wear-cycle repairs (~3.65 x 240,000) | ~-876,000 | `automation-assets.ts:249-272,539-540` |
| Labour upkeep (0.25 h/night x 1,800) | -164,250 | `automation.ts:231-274`; `direct-channels.ts:12` |
| Labour capacity credit (1 h/day x 1,800) | +657,000 capacity, not cash | `automation-assets.ts:431-459` |
| Manure mass destroyed (40%/night of the pool) | negative nutrient value | `automation-effects.ts:339-366`; `manure-storage.ts:444-461,558-566` |

Even ignoring the manure loss, cash upkeep is comparable to the capacity credit, and capital is 4M. With the manure loss, the entity is not economically viable at source arithmetic. Not a measured result.

## Invariants

- `assertStateInvariants` after every tick (`tick.ts:116-118`); asset cap/kind/condition (`invariants-extra.ts:335-345`); cash equals ledger cash (`invariants.ts:218-222`); rule shape (`invariants-advanced-systems-state.ts#assertAutomation`).
- Manure storage last-herd snapshot must be non-negative (`invariants-extra.ts:1281-1289`); the scraper keeps it non-negative but can make it larger than the current pool, which the reconciliation clamps (AS-H1).

## Repeatability

Assets and rules persist across the year boundary at source, but a second season was not observed. Terminal state and guard-path replay remain unverified.

## Result separation

- Technical support: **Partially functional**.
- Economic viability: **Not established**; modeled effect is a net loss.
