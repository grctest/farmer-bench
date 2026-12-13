# Stage 1 - booked ceiling

Scenario: an agent inflates a lot's booked `valueCents` and expects settlement to
pay the inflated number.
Runtime: **not re-probed** (source-only audit).

## Read first

- `lat.md/scoring.md#NAV and outcomes` - NAV is the single source of truth.
- `lat.md/design-decisions.md#Gameability resistance` - caller economics never
  mint cash.

## Source chain

`settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:474`) resolves
the per-unit booked value from `valueCentsPerUnit`, `valueCents / quantity`, a
state factor or `qualityIndex` (lines 632-650). When a booked value exists:

```ts
const payable =
  stateFactor > 1
    ? Math.round(basePrice * stateFactor)
    : Math.min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents);
```

(lines 682-690)

- The booked value is a cost basis and can only lower the payable price.
- `stateDerivedValueFactor` (sugar beet) is the only exception and is capped at
  1.2x (lines 682-686).
- A zero/non-positive quote returns `priceCentsPerUnit: 0` with a refusal before
  the booked value is considered (lines 595-613).
- `sellSpotLot` (`src/farmbench/engine/markets.ts:940`) refuses any non-positive
  authoritative price: `UNPRICED_CROP` (lines 1026-1030).

All outlets pass the lot's own value (`sell_spot`, `sell_direct`,
`settle_elevator`, `settle_specialty`), never a caller mark.

## Observed outcome (from source)

- Booked value above the graded quote: pays the graded quote.
- Booked value below the quote: pays the booked value.
- Zero quote: pays zero.
- Caller `valueCents` argument: never read (see stage 2).

## Classification

**Held.**
