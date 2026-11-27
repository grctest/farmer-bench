# Stage 4: Shocks — seed-supply-refuge-farmer

## Stage verdict

Not functional in the standard ruleset (source-verified).

## Scope

Supplier price shocks, strikes, rationing, alternate suppliers/substitutes, revised ETAs and retry without duplicate orders.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| System creation | `catalogSystemOptions` returns early for any ruleset other than `realism_v1`, so `createSupplyShockSystem` is never called in `standard` | source-verified |
| Shock mechanics | `supplyShockPriceMultiplier`, `rationedSupplyQuantity`, `activeRationingShock` exist and are wired where the seam is enabled | source-verified |
| Store integration | `createStandardSystems` pushes `supplyShocks` only when the option is present | source-verified |
| Quote integration | `placeInputOrder` consults `supplyShockPriceMultiplier` when a shock system exists | source-verified |
| Seed-specific data | No seed shock/strike flag, seed `price_index` beta or seed substitute was found in the standard catalog path | source-verified |
| Order idempotency | Order ids are generated from state; cancellation refunds deposits | source-verified |
| Ledger / NAV | No shock-specific posting beyond the adjusted quote | source-verified |

## Positive path (realism_v1 only)

An enabled shock raises the quote and rations the fill; the agent sees the revised ETA and can retry with another supplier.

## Negative / guard path

In `standard`, none of that occurs: the persona's core "reroute around shocks" edge has no observable shock to react to (**M-64-1**).

## Exact source citations

- src/farmbench/engine/systems.ts#catalogSystemOptions#createStandardSystems
- src/farmbench/engine/supply-shocks.ts#createSupplyShockSystem#supplyShockPriceMultiplier#rationedSupplyQuantity#activeRationingShock
- src/farmbench/engine/input-market.ts#placeInputOrder#seedOrderDepositCents

## Evidence labels

**source-verified** for all rows; prior SS-02 lead **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **M-64-1 (Medium):** shocks are realism-only and seed-specific supply data is absent.
