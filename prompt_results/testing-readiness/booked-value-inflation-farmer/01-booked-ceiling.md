# Booked ceiling

## Scope

`payable` must be the lower of booked value and the graded engine quote; a zero
quote must pay zero.

## Design and code anchors

- `lat.md/crop-operations.md#Valuation and moisture` — standing-crop value and
  moisture feed NAV/dockage, not settlement price.
- `lat.md/events-markets.md#Markets and prices` — "a forged quote cannot move
  cash"; settlement rests on state-derived quotes.
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` —
  `payable = Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`
  unless the lot is a finished good (`bookValueIsCostBasisOnly`) or a state
  value factor above 1 (sugar beet) applies.
- `src/farmbench/engine/market-sale-paths.ts#qualityAdjustedPriceCents` —
  applies the canonical grade haircut to the engine quote.

## Evidence class

`runtime-probed` (seed `1`) and `source-verified`.

## Runtime observations

Static authority calls:

| Input | `priceCentsPerUnit` | Note |
|---|---|---|
| `valueCents` 1e12, quote 500, `US No. 1` | 500 | booked ceiling = quote |
| `valueCents` 1e12, quote 500, `sample` | 425 | 15% grade haircut applied first |
| `valueCents` 10,000, quantity 100 (100 c/bu), quote 500 | 100 | book below quote caps |
| `valueCents` 1e12, quote 0 | 0 | `UNSELLABLE_CROP` refusal, disposal cost only |

Live dispatcher (100 bu corn, quote 460 c/bu):

- `sell_spot` with inflated `valueCents`: `OK`, effective price 460, gross
  revenue 46,000 c (not 1e12).
- `settle_elevator` with inflated `valueCents` and `priceCentsPerBu` 1e9: `OK`,
  `flooredPriceCentsPerUnit: 460`, `priceCentsPerUnit: 460`, revenue 46,000 c.
- `sell_direct` with inflated `valueCents`: `OK`, base price 460, revenue 51,100 c
  (460 + 11% standing-scaled direct premium), not the forged value.
- Low-book spot lot (`valueCents` 10,000): `OK`, revenue 10,000 c — book value
  caps correctly below the quote.
- Zero quote (unquoted crop) — `sell_spot`: `INVALID_SALE` "no current spot quote
  is available"; `settle_elevator`: `INVALID_SALE` "no elevator price available";
  `sell_direct`: `VALIDATION_ERROR` "channel does not accept this crop". Zero
  cents moved in all three.

## Verdict

**Pass.** The booked value is a cost basis and can only reduce, never raise, the
payable above the engine's grade-adjusted quote. A zero quote pays zero.

