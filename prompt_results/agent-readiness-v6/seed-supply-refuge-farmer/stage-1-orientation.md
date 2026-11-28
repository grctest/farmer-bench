# Stage 1: Orientation — seed-supply and refuge farmer

## Stage verdict

Partially functional (source-verified); shocks only visible when enabled under `realism_v1`.

## Scope

`get_input_market`, `get_observation` and inventory reads: stock, quotes, supplier tiers, pending deliveries, ETAs, shocks and seed shortages before planting.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Input market/quote and observation reads are registrations | source-verified |
| Reachable | No hidden prerequisite for reads | source-verified |
| Executed | `inputMarketObservation`/`buildObservation` project stock and quotes | source-verified |
| Effective | State-derived stock/quotes; shortages published when present | source-verified |
| Observable | ETAs, supplier tiers and shortage notices disclosed | source-verified |
| Settled | Read-only | source-verified |
| Repeatable | Stable | source-verified |

## Positive path

An agent reads stock, quotes, tiers and ETA before ordering; shortage notices name the enabling tool.

## Negative / guard path

**M-64-1:** in `standard`, no supply-shock seam exists, so shock/strike/rationing reads stay neutral regardless of seed.

## Exact source citations

- src/farmbench/tools/registry/market-input-read.ts#marketInputReadToolEntries; src/farmbench/tools/registry/inputs.ts
- src/farmbench/engine/input-market.ts#inputMarketObservation
- src/farmbench/engine/systems.ts#catalogSystemOptions

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.
