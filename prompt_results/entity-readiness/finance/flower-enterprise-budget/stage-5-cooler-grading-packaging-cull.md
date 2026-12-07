# Stage 5 - Cooler, grading, packaging and cull costs

## Evidence matrix

| Item | Detail | Source | Evidence |
|---|---|---|---|
| Cooler capital | `FLOWER_COOLER_CAPITAL_CENTS = 400_000` | `engine/infrastructure-assets.ts:344` | source-verified |
| Cooler spec | capacity 2,400 bunches, 3.5 C / 92.5% RH | `infrastructure-assets.ts:346-356` | source-verified |
| Operating cost | 900c/day energy + 200c/day handling | `infrastructure-assets.ts:361-362` | source-verified |
| Night posting | `postFlowerCoolerOperatingCost` at Night | `engine/market-system.ts:438` | source-verified |
| Capacity gate | `flowerCoolerCapacityGate` | `infrastructure-assets.ts:480-522`; `tools/registry/storage.ts:1328` | source-verified |
| Cooler cost in budget | counts "Build flower cooler" **and** operating memos | `engine/flower-enterprise.ts:197-217` | source-verified |
| Grading/packing lines | `bouquet`, `wreath`, `dried_flowers` process flower inputs with labour/energy/yield | `engine/value-added-processing.ts:152-196`, `:619-701` | source-verified |
| Cull disposal | `disposeFlowerLot` charges 25c/bunch to losses | `engine/flower-enterprise.ts:38`, `:470-535` | source-verified |
| Cull share | computed from **on-hand inventory only** | `flower-enterprise.ts:598-605`, `:642-645` | source-verified |
| Settlement cull | culls the unsold remainder of a partially taken lot | `flower-enterprise.ts:371-402` | source-verified |

## Trace

Cooler nights are posted at Night and the capacity gate refuses over-capacity storage with `COOLER_FULL`/`COOLING_REQUIRED`. Grading/packing lines charge capital, labour minutes and energy. Cull disposal is paid. But the enterprise budget counts **capital** cooler spend as an expense while the same cooler is a NAV asset, counts no grading/packing/packaging cost, and its cull share ignores culls recorded at settlement (the rollover snapshot aggregates them, `flower-enterprise.ts:574-577`). Worse, a partial florist sale turns the unsold remainder of each touched lot into `cull` (`:371-402`), so unsold saleable bunches are destroyed rather than held.

## Verdict

**Partially functional.** Costs are live in the ledger but the enterprise margin misstates them and the settlement culls inventory destructively (findings FBE-01/FBE-02/FBE-05/FBE-06).
