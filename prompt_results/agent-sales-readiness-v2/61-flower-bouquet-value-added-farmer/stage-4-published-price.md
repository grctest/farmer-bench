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

`finishedGoodPriceCentsPerKg('processed_bouquet')` -> `PROCESSING_LINES.bouquet.salePriceCentsPerKg` (4,200). It has three live callers: the status readout, the direct-channel base price, and the product-sale helper. On `sell_direct`, `directSalePriceCents(basePrice, premiumPct, standing)` is only the channel quote fed into `settledLotPriceCents` (`market-channels.ts:1095-1115`); the final payable is the lesser of that quote and the lot's booked cost per kg, and `sellSpotLot` can still refuse for lack of an authoritative quote (NEW-01). On `sell_product` the register price itself is the payable (`markets.ts:215-231`).

## What works

The published price is the price the engine settles from, and caller price keys are reported as ignored rather than used.

## What is broken

The register price is the payable only on `sell_product`; on `sell_direct` it is a cap over the booked cost, so the two outlets disagree (NEW-02). The missing grade haircut is recorded in Stage 3.

## Fix

Make one finished-good settlement reader the authority (NEW-02 fix), and keep the register price as the engine quote with the booked value as accounting-only.
