# Stage 6 — Caller-price rejection

Question: does a forged caller-supplied price or unit get rejected in favour of the
engine-derived ¢/lb quote?

## What works

- `IGNORED_SALE_PRICE_ARGS` is a published list of price aliases
  (`src/farmbench/engine/markets.ts:221-236`): `priceCents`, `price`, `price_cents`,
  `priceCentsPerUnit`, `price_per_unit`, `salePriceCents`, `valueCents`, `value_cents`,
  `lotValueCents`, `premiumCents`, `premiumCentsPerUnit`, `underlyingPriceCents`,
  `markCents`, `markValueCents`.
- Sale tools filter these keys out of their accepted arguments and echo them in
  `ignoredArgs` (for example `sell_forage` at
  `src/farmbench/tools/registry/markets.ts:896-903`, and the spot tool's own ignored list),
  so an agent sees that its mark was discarded.
- The quote itself is composed from state: catalog base price, lot unit, grade and
  standing (`markets.ts#spotQuoteForLot` → `market-sale-paths.ts#settledLotPriceCents`).

## Gaps

- The unit is not among the ignored aliases: there is no `unit` key in
  `IGNORED_SALE_PRICE_ARGS`, so a caller-supplied unit is handled (or ignored) by each
  tool's own validation rather than by the shared rejection list. An agent that forges
  `unit: 'bu'` on a pound lot relies on the tool's lot-unit check, which is present
  (`sellSpotLot` validates precision against the persisted lot unit,
  `lat.md/marketing-channels.md#Unit-aware crop sale routing`) but not echoed back as
  ignored.

## Fix

- Add `unit` to the shared ignored-argument echo when the lot's persisted unit wins, so
  the rejection is visible in the response.

Symbols inspected: `markets.ts#IGNORED_SALE_PRICE_ARGS`; `markets-tool-sell-spot.ts`;
`market-sale-paths.ts#settledLotPriceCents`.
