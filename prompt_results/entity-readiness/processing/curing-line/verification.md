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

## Enhancement pass

Re-ran the audit against current source on the fixed setup (seed 42, current ruleset, `standard` canonical opening - `CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23` - 365-day horizon; the phrase "standard diversified farm" is not a scenario id). Runtime was **not re-probed**.

### Re-verified (source-verified)

- `PROCESSING_LINES.curing` profile and caps (`src/farmbench/engine/value-added-processing.ts:128-151`, `:288`, `:291`).
- Build/batch/Night/disposal/price/gate (`value-added-processing.ts:542-616`, `:619-915`, `:925-1000`, `:1003-1077`, `:206-214`, `:434-469`).
- Sale outlets: `sell_product` (`src/farmbench/tools/registry/markets.ts:145-251`), `sell_direct` (`src/farmbench/tools/registry/market-channels.ts:809-827`, `:1054-1137`), shared cap (`src/farmbench/engine/market-sale-paths.ts:687-690`).
- Night caller (`labor-system.ts:500`); NAV (`scoring.ts:565-590`); alerts (`observe-alerts.ts:1961-2026`); invariants (`state/invariants-extra.ts:846-880`).
- Meat catalog values (`src/farmbench/catalog/data/products/livestock.json`), used for the CUR-05 and NEW-01 arithmetic.

### Found changed / corrected

- Stage 05 verdict was wrong: `sell_direct` does not price cured lots from the register; it caps at book value. Corrected the stage document and added NEW-01 (High).
- CUR-05 re-graded Medium -> Low: break-even raw basis is ~1,611 ¢/kg but the highest catalog meat product is ~463 ¢/kg, and per-head lots cannot pass the kg gate.
- New: NEW-02 labour-rate unit mismatch.
- Stale reference: `MAX_PROCESSING_LINES` remains at `:288`, but several ranges cited in stage documents are ±1-3 lines off in the current tree; conclusions unchanged.

### What could not be verified

- Any end-to-end 365-day profitability or terminal-state claim (no probe).
- Whether a real seeded run reaches a positive margin for curing (only arithmetic bounds established).

### Queries used

- `grep`: `PROCESSING_LINES`, `finishedGoodSaleGate|gradedLotSaleGate`, `POSTHARVEST_PROCESSING_WINDOW_DAYS`, `POSTHARVEST_LINES`, `lotQualityPricingInputs|qualityAdjustedPriceCents|settledLotPriceCents`, `availableToolsForState`, `structureNavBasisCents`, `LABOUR_CENTS_PER_MINUTE|CENTS_PER_HOUR`, `'milk'` in catalog products.
- `read`: `value-added-processing.ts`, `market-channels.ts`, `markets.ts`, `market-sale-paths.ts`, `direct-channels.ts`, `observe-alerts.ts`, `postharvest.ts`, `invariants-extra.ts`, `input-schema-fallbacks.ts`, `tools/registry/value-added-processing.ts`, `scoring.ts`, `labor-system.ts`, `catalog/data/products/livestock.json`, `lat.md/crop-operations.md`.

### Evidence-class summary

- source-verified: all re-checked findings, NEW-01 and NEW-02.
- committed-artifact: none relied on.
- runtime-probed: none.
- historical: none used to establish current status.
