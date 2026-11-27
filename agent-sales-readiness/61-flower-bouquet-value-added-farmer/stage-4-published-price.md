# Stage 4 — Published price

`finishedGoodPriceCentsPerKg` must have live callers and set the price the finished-good sale settles from. It does for five lines; no bouquet/wreath product id resolves.

## What works

- `finishedGoodPriceCentsPerKg(productId)` (`value-added-processing.ts:145-153`) strips the `processed_` prefix and returns `PROCESSING_LINES[kind].salePriceCentsPerKg`; `isProcessingLineId` (`:286-288`) prevents arbitrary suffixes.
- Live callers: `tools/registry/markets.ts:123` (sets the sale price), `:654` (route detection), `tools/registry/market-channels.ts:339` (finished-price detection and expiry branch), `tools/registry/value-added-processing.ts:98` (status readout). There is no dead literal.
- `sellFinishedGoodLot` uses that price at `markets.ts:179-189` through `sellSpotLot`, which posts cash and debits the lot, so the published price becomes cash for existing finished goods.
- `FINISHED_GOOD_PRICE_ARGS` (`markets.ts:95-100`) prevents caller prices from entering that value.

## What is broken or missing for an AI agent

- `finishedGoodPriceCentsPerKg('processed_bouquet')` returns `undefined` (`:148-152`) because `bouquet` is not a line key, so `sellFinishedGoodLot` returns `UNKNOWN_PRODUCT` (`markets.ts:124-126`) before any cash posting.
- The price register is a code literal inside `PROCESSING_LINES` (`value-added-processing.ts:38-135`) with no catalog `processed_*` rows (comment at `:31-36`); no provenance is published through `catalog/source-register.ts`.
- `sellFinishedGoodLot` does **not** pass the price through `settledLotPriceCents` (`markets.ts:179-189` vs `market-sale-paths.ts:123-208`), so the "payable price is capped by the engine quote and grade-adjusted from the source lot" criterion is not met even for existing lines (F-04).
- The direct channel reads `finishedPrice` at `market-channels.ts:339` and uses it as `basePrice` at `:734`, then applies the channel premium — so a flower finished good would have two different price paths if both lines were added.

## How to fix

1. Add bouquet/wreath rows to `PROCESSING_LINES` with sourced `salePriceCentsPerKg`, registered in `catalog/provisional.ts#PROVISIONAL_REGISTER` and `catalog/source-register.ts#SOURCE_REGISTER`.
2. Insert `settledLotPriceCents` between the register price and `sellSpotLot` at `markets.ts:179-189`, passing the finished lot's `grade` and `valueCents` so the register price is a ceiling, not a flat mint.
3. Choose one price path between `sell_finished_good` and `sell_direct` for finished flower goods and document it in `get_market_channels` (`quotes.ts:299-307`).

## Evidence

- `src/farmbench/engine/value-added-processing.ts:31-153,286-288`; `tools/registry/markets.ts:95-100,123-126,179-189,654`; `tools/registry/market-channels.ts:339,734`; `engine/market-sale-paths.ts:123-208`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_finished_good', { product: 'processed_bouquet', quantity: 5 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: `UNKNOWN_PRODUCT` at `markets.ts:124-126`, cash unchanged. [[lat.md/marketing-channels#Marketing channels]]
