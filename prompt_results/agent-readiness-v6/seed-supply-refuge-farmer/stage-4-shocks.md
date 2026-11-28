# Stage 4: Shocks — seed-supply and refuge farmer

## Stage verdict

Not functional in standard ruleset — source-verified M-64-1.

## Scope

Supplier price shocks, strikes, rationing, alternate-supplier/substitute behaviour, revised ETAs and retry without duplicate orders.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Shock reads exist but seam is regime-gated | source-verified |
| Reachable | `catalogSystemOptions` creates `supplyShocks` only for `realism_v1` | source-verified |
| Executed | `supplyShockPriceMultiplier`/`rationedSupplyQuantity` live when the system exists | source-verified |
| Effective | Standard runs never apply them to seed quotes/fills | source-verified |
| Observable | No seed shock/strike/rationing notice in standard | source-verified |
| Settled | No shock settlement in standard | source-verified |
| Repeatable | N/A in standard | source-verified |

## Positive path (realism_v1 only)

A seeded supply shock raises the seed quote and rations fill through the same quoter.

## Negative / guard path

**M-64-1:** in the recorded `standard` ruleset the persona's reroute-around-shocks edge has nothing to react to.

## Exact source citations

- src/farmbench/engine/systems.ts#catalogSystemOptions (line 87)#createStandardSystems
- src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem#supplyShockPriceMultiplier#rationedSupplyQuantity#activeRationingShock

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **M-64-1 (Medium):** standard ruleset has no shock seam.
