# Stage 4 — Unit leakage guard

The oilseed lot must not be sold through a `sunflower_flowers` bunch channel in bunches, and an attempt must be rejected rather than double-paying or mispricing the pounds. There is no bunch channel, so leakage is impossible by absence rather than by an explicit guard.

## What works

- `CANONICAL_UNITS` (`core/units.ts:13-19`) has no `bunch` unit, so a bunch-denominated quantity cannot be validated by the canonical vocabulary.
- `sell_direct` checks channel crop scope before pricing: `!channel.crop_ids.includes('*') && !channel.crop_ids.includes(crop)` returns `VALIDATION_ERROR` / "channel does not accept this crop" (`market-channels.ts:364-379`). No channel in `markets.json:4-115` carries a flower crop id.
- `sellFinishedGoodLot` rejects an unknown product with `UNKNOWN_PRODUCT` (`markets.ts:123-126`), and `sell_spot` resolves a lot by `productId` (`markets.ts:561-566`), so a `sunflower_flowers` sale cannot find an oilseed lot.
- `settledLotPriceCents` reads the lot's own `grade`/`valueCents` (`market-sale-paths.ts:126-129,166-178`), so a caller cannot relabel pounds as bouquets at settlement.

## What is broken or missing for an AI agent

- **No explicit unit guard.** There is no check that a lot's `unit` matches the channel/product's unit before sale. If a florist channel and `sunflower_flowers` product were added naively, `sell_direct` would price a pounds lot with a bunch premium and capacity, and nothing would reject it (F-03).
- The rejection an agent actually observes for a bunch attempt is `UNKNOWN_CHANNEL`/`NO_SUCH_LOT`, not the required "missing-product or unit-mismatch" reason tied to units.
- `productId` is the only lot identity used at sale (`markets.ts:561-566`, `market-channels.ts:418-426`); there is no `handlingClass`/`unit` cross-check even between the two `sunflower` and hypothetical `sunflower_flowers` ids.
- `isOilseedWeightLot` (`crop-quality.ts:1601-1606`) exists but has no sale-path caller — it is an advisory helper for this lens (F-03).

## How to fix

1. Add a `assertSaleUnit(lot, channelOrProduct)` gate in `sell_spot`/`sell_direct` that rejects a unit mismatch with `UNIT_MISMATCH` naming the lot id and expected unit.
2. Call `isOilseedWeightLot` (`crop-quality.ts:1601-1606`) on the sale path so an oilseed lot can never be priced through a bunch channel.
3. Give flower products an explicit `sunflower_flowers` catalog record so the guard has both sides to compare.

## Evidence

- `src/farmbench/core/units.ts:13-19`; `tools/registry/market-channels.ts:364-379,418-426`; `engine/markets.ts:123-126,561-566`; `engine/market-sale-paths.ts:126-129,166-178`; `engine/crop-quality.ts:1601-1606`.
- Exact probe: `bun run farmbench run --driver scripted_farm_year --seed 1`, then `invokeTool('sell_direct', { channel: 'florist_bunch', crop: 'sunflower_flowers', lotId: '<oilseed-lot>', quantity: 10 })`. Fixed seed 1. Observed ledger delta: **not captured** — `bun` unavailable (F-09); source-predicted: `UNKNOWN_CHANNEL` at `market-channels.ts:343-349`, ledger flat (no unit reason). [[lat.md/enterprise-economics#Chains and sale paths]]
