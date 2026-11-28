# Stage 5: Shocks — input bulk-buyer farmer

## Stage verdict

Not functional in standard ruleset — source-verified IB-01.

## Scope

Price shocks, strikes, rationing, revised ETAs and inventory bridging without duplicate deliveries or caller-forged availability.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Shock reads exist but are regime-gated | source-verified |
| Reachable | `catalogSystemOptions` creates `supplyShocks` only for `realism_v1` | source-verified |
| Executed | `supplyShockPriceMultiplier`/`rationedSupplyQuantity` live when present | source-verified |
| Effective | Standard quotes and fills never see shocks | source-verified |
| Observable | No shock/strike/rationing notice in standard | source-verified |
| Settled | No shock settlement in standard | source-verified |
| Repeatable | N/A in standard | source-verified |

## Positive path (realism_v1 only)

A seeded shock raises quotes and rations delivery; inventory bridges until restock.

## Negative / guard path

**IB-01:** the recorded `standard` persona has no shock to time purchases against.

## Exact source citations

- src/farmbench/engine/systems.ts#catalogSystemOptions (line 87)#createStandardSystems
- src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem#supplyShockPriceMultiplier#rationedSupplyQuantity

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **IB-01 (High):** standard ruleset has no shock seam.
