# Stage 4 — Unit leakage guard

Question: can the oilseed lot be sold through a `sunflower_flowers` bunch channel in
bunches, and is that rejected rather than double-paying or mispricing the pounds?

## What works

- The two products are distinct crop ids: `sunflower` (oilseed) and `sunflower_flowers`
  (ornamental), each with its own catalog record and handling profile.
- Bunch channels are crop-scoped: `florist_direct` and `flower_cull` list only
  `cut_flowers` and `sunflower_flowers` (`src/farmbench/catalog/data/markets/markets.json`),
  and `sell_direct` refuses any crop not in `channel.crop_ids`
  (`src/farmbench/tools/registry/market-channels.ts:541-542`).
- Quote units are per crop: `MARKET_PRICE_UNITS.sunflower = 'lb'` while
  `sunflower_flowers = FLOWER_SALE_UNIT` (`src/farmbench/engine/markets.ts:309-311`), and
  `marketPriceUnit` is the single derivation used by price validation and capacity keys.
- The shared bushel-only gate (`market-sale-paths.ts#bushelOnlyLotBlock`) is fail-closed for
  ornamental lots, so a bunch cannot be read as a bushel or ton by any outlet that forgot
  its own unit check (`lat.md/marketing-channels.md#Unit-aware crop sale routing`).

## Gaps

- No leak was found in the channel scope or unit resolution. The remaining risk is
  indirect: the generic `sell_spot` path accepts any product id, so an agent that names
  the ornamental product on a spot sale is refused by the flower-grade/unit gates rather
  than by a sunflower-specific check. That is acceptable fail-closed behaviour but it
  means the isolation is enforced by grade/unit tables, not by a single sunflower owner.

## Fix

- None required beyond keeping the two crop ids distinct in every new channel row; add a
  catalog loader check that a sunflower (oilseed) lot can never appear in a bunch-unit
  channel and vice versa.

Symbols inspected: `markets.json`; `market-channels.ts`; `markets.ts#MARKET_PRICE_UNITS`,
`#marketPriceUnit`; `market-sale-paths.ts#bushelOnlyLotBlock`.
