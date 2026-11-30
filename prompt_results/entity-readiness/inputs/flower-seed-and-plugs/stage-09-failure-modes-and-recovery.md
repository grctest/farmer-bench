# Stage — Failure modes and recovery — Flower seed and plug SKUs — Fully functional

Audited against current `src/` for entity `flower_seed_and_plugs`. Evidence classes: SV=source-verified, CA=committed-artifact, RP=runtime-probed, H=historical. Runtime was not re-probed; no dispatcher path is claimed to succeed.

## Evidence matrix

| Claim | Evidence | Source symbol | Result |
|---|---|---|---|
| Unknown SKU / insufficient cash / stock cap specific | SV | `input-market.ts#placeInputOrder/#supplierConstrainedQuantity` | PASS |
| Deposit without delivery / cancel recoverable | SV | `input-market.ts#cancelInputOrder` | PASS |
| Wrong-crop lot / no seed at plant / license refusal specific | SV | `registry-work-order-planting.ts:872-914; varieties.ts:334` | PASS |
| No mint/double-post/plant-without-seed path | SV | `input-market.ts#consumeSeedInventoryForPlantOrder` | PASS |

## Complete trace

- **Tool**: All order, cancel, relicense and plant actions.
- **Schema**: Aliases admitted; validation precedes mutation.
- **Availability**: Guards are specific codes with enabling tools.
- **Handler**: Each guard returns state unchanged (or a marker) with a specific code.
- **Mutation**: Non-destructive on failure; retry uses the disclosed enabling tool.
- **Night**: No orphaned in-transit orders after cancellation.
- **State**: No phantom inventory minted.
- **Observation**: Rejections disclose next enabling tool.
- **Ledger**: No double-post on retry.

## Open findings for this stage

- No open finding: every applicable gate passes in current source (source-verified).

## Regression scenarios

- **Positive:** a correctly formed action reaches the handler, mutates the expected state once and is observable in the next read/NAV.
- **Negative:** a forged price, wrong crop, insufficient cash, invalid zone or blocked precondition is refused with a specific non-destructive code and a disclosed enabling tool.

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `crops.ts`, `economics.ts`, `products.ts`, `schemas.ts`, `seed-populations.ts`, `crop-completion.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.
