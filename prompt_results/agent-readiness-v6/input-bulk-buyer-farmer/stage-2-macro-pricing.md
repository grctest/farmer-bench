# Stage 2: Macro pricing — input bulk-buyer farmer

## Stage verdict

Partially functional (source-verified), with Medium IB-04.

## Scope

Catalog base prices, commodity-index coupling, supplier tiers and shocks produce one honest quote shared by reads and mutations.

## Evidence matrix

| Gate | Current source | Evidence |
|---|---|---|
| Exposed | Quotes published by quote tools and observation | source-verified |
| Reachable | Catalog and market state available | source-verified |
| Executed | `macroAdjustedUnitPriceCents` uses one catalog-derived base | source-verified |
| Effective | Commodity beta applied; energy beta dead (no `energyMovePct` passed) | source-verified |
| Observable | Quote parity between reads and mutations | source-verified |
| Settled | Quotes feed cash postings | source-verified |
| Repeatable | Deterministic on state | source-verified |

## Positive path

A commodity move shifts the published quote consistently in reads and orders.

## Negative / guard path

**IB-04:** an energy move cannot shift quotes because callers omit `energyMovePct`; the coupling table's energy column is inert.

## Exact source citations

- src/farmbench/engine/input-market.ts#MACRO_COUPLING_BETAS#macroAdjustedUnitPriceCents#placeInputOrder (lines 698-706)
- src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL (lines 1152-1180)

## Evidence labels

**source-verified** throughout; no **runtime-probed** claim.

## Stage-specific finding

- **IB-04 (Medium):** dead energy beta.
