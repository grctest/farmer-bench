# Verification — flower value-added farmer

## Fixed setup

- Seed: 42
- Ruleset: `realism_v1` (current single ruleset)
- Opening scenario: standard diversified farm
- Horizon: 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized)

## What verified

- `PROCESSING_LINES` includes bouquet, wreath and dried-flower profiles with flower input aliases (`src/farmbench/engine/value-added-processing.ts:157-195`).
- `rawInputProductId` maps `cut_flowers`/`sunflower_flowers` to `'flower'` (`value-added-processing.ts:247-255`).
- `processValueAddedBatch` consumes whole bunches, mints a positive `processed_*` kg lot with `processedFromLotId`, posts labour/energy/packaging, and validates everything before mutating (`value-added-processing.ts:619-915`).
- `advanceProcessingNight` applies a one-time 60% haircut guarded by `batch.spoiled` and posts a cash-neutral write-down (`925-1000`).
- `finishedGoodSaleGate` blocks spoiled/untraceable/withdrawal lots and is called by every sale outlet (`434-469`; `markets.ts:203`, `market-channels.ts:810`, `markets-specialty.ts:967`, `market-system.ts:1476`).
- Caller grade/price arguments are ignored and echoed (`value-added-processing.ts:133-138`).
- Packaging is accepted by the tool and stored on the batch (`115`, `402-405`, `750-752`, `799-805`).

## What did not verify

- No 365-day seed-42 run was executed; no runtime success or profitability is claimed.
- Whether an expired-but-not-yet-Night lot can be sold was reasoned from source, not probed.
- Economic viability of the persona is unknown.

## Search queries used

- `flower|bouquet|wreath|dried|bunch` over `src/farmbench` (engine)
- `export (function|const) (PROCESSING_LINES|buildProcessingLine|processValueAddedBatch|...)` over `src/farmbench`
- `finishedGoodSaleGate|gradedLotSaleGate|finishedGoodPriceCentsPerKg|getLotProvenance` over `src/farmbench`
- `advanceProcessingNight|advancePostharvestNight|valueAddedAlerts|postharvestAlerts` over `src/farmbench`
- `process_value_added_batch|build_processing_line|packaged` over `src/farmbench/tools/input-schema-fallbacks.ts`

## Evidence summary

| Claim | Class |
|---|---|
| Ornamental lines and aliases exist | source-verified |
| One-time expiry haircut | source-verified |
| Sale gate enforced at outlets | source-verified |
| Wrong-lot selection in `sell_product` | source-verified |
| Expiry timing gap | source-verified |
| Packaging observability gap | source-verified |
| Profitability | not established |

## Results

Verdict: **Partially functional** (technical), **not established** (economic). Findings: 0 Critical, 0 High, 3 Medium, 2 Low.
