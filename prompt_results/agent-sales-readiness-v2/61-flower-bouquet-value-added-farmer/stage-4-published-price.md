# Stage 4 - Published price

Fixed evidence: seed 42, current ruleset, 365 days. Ledger delta: **not re-probed**.
Status: **works**.

## Evidence matrix

| Gate | Evidence | Source symbol | Class |
| --- | --- | --- | --- |
| Register price helper | returns the line price for `processed_<kind>` | `src/farmbench/engine/value-added-processing.ts:206` | source-verified |
| Caller: status readout | `salePriceCentsPerKg`/`expectedRevenueCents` | `src/farmbench/tools/registry/value-added-processing.ts:172` | source-verified |
| Caller: direct sale | `finishedPrice` used as `rawBasePrice` | `src/farmbench/tools/registry/market-channels.ts:461`, `:1055` | source-verified |
| Caller: product sale | `sellFinishedGoodLot` reads the register price | `src/farmbench/tools/registry/markets.ts:159` | source-verified |
| Caller mark cannot override | price-like args echoed as ignored | `src/farmbench/tools/registry/market-channels.ts:857`; `src/farmbench/tools/registry/markets.ts:824` | source-verified |

## Trace

`finishedGoodPriceCentsPerKg('processed_bouquet')` -> `PROCESSING_LINES.bouquet.salePriceCentsPerKg` (4,200). It has three live callers: the status readout, the direct-channel base price, and the product-sale helper. The settlement price on `sell_direct` is `directSalePriceCents(basePrice, premiumPct, standing)` where `basePrice` is this register price; on `sell_product` it is the register price itself.

## What works

The published price is the price the engine settles from, and caller price keys are reported as ignored rather than used.

## What is broken

Nothing in this stage; the missing grade haircut is recorded in Stage 3.

## Fix

None.
