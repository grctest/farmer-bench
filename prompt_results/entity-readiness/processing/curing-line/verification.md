# Curing line - verification

## Fixed evidence setup

- Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime behaviour **not re-probed**: no dispatcher probe was authorized; no `bun test`, no live provider, no lat CLI.

## What I verified (source-verified)

- `PROCESSING_LINES.curing` profile figures (capital, capacity, yield, shelf life, price, grade, input aliases).
- `MAX_PROCESSING_LINES = 6`; `buildProcessingLine` guards, ledger posting and structure/NAV creation.
- `processValueAddedBatch` capacity, yield, id minting, caller price/grade ignoring.
- `advanceProcessingNight` caller in `labor-system.ts:500`, expiry test and 0.6 haircut ledger.
- `finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate`, `sell_direct` and `sell_product` paths.
- `get_value_added_status`, `valueAddedObservation`, `valueAddedAlerts`.
- Value-added invariants and `computeNav` structure/inventory inclusion.

## What I could not verify

- Any end-to-end 365-day profitability or terminal-state claim (no probe).
- Whether a real seeded run reaches a positive margin for curing (only arithmetic bounds established).

## Queries/commands used

- `grep -rn` over `src/farmbench/engine` and `src/farmbench/tools` for `advanceProcessingNight`, `finishedGoodPriceCentsPerKg`, `finishedGoodSaleGate`, `gradedLotSaleGate`, `PROCESSING_LINES`, `packaged`.
- Direct reads of `value-added-processing.ts`, `postharvest.ts`, `scoring.ts`, `market-sale-paths.ts`, `observe-alerts.ts`, `labor-system.ts`, `tools/registry/value-added-processing.ts`, `tools/registry/market-channels.ts`, `tools/registry/markets.ts`.

## Evidence-class summary

- source-verified: all stage matrices and findings.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none used to establish current status.
