# Grade downgrade

## Scope

Confirm `GRADE_DISCOUNTS` is applied to the settled price of a downgraded lot.

## Source chain (`source-verified`)

- Canonical table: `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` (line 15), with `sample: 0.15`, `feed: 0.12`, `US No. 2: 0.02`, `US No. 3: 0.05`, `DEFAULT_GRADE_DISCOUNT = 0.05`. `CANONICAL_GRADE_DISCOUNTS` is the exact same object.
- `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` (line 408) forwards the same object; `qualityAdjustedPriceCents` (line 438) returns `round(price * (1 - rate))`.
- Sale authority: `settledLotPriceCents` (`market-sale-paths.ts:645`) resolves the persisted/downgraded grade through `cropQualityRefusal` and `resolvedGrade` and calls `qualityAdjustedPriceCents` for `gradeAdjustedMarketPriceCents`; `spotQuoteForLot` (`markets.ts:860`) uses `effectiveGradeForLot(lot)` and passes it in.
- `sellSpotLot` (`markets.ts:951`) refuses to honor a higher state-derived price on a `sample` lot: `effectiveGradeForLot(lot) === 'sample' || !priceIsStateDerived ? authoritativePriceCents : priceCentsPerUnit`.
- Caller-supplied prices: `sell_spot` rejects pricing args outright (probe below); `sellSpotLot` ignores any non-state-derived caller price otherwise.

## Runtime probe (seed 1) — `runtime-probed`

1. `GRADE_DISCOUNTS` identity check: `grade-discounts.ts#GRADE_DISCOUNTS === market-sale-paths.ts#GRADE_DISCOUNTS === CANONICAL_GRADE_DISCOUNTS` → `true`; `sample` rate `0.15`.
2. PHI-downgraded corn lot (7,200 bu) settled through `sell_spot`:

```text
control:          grade "US No. 1"  priceCentsPerUnit 460  effectivePriceCentsPerUnit 460  revenue 3,312,000
PHI sample lot:   grade "sample"    priceCentsPerUnit 460  effectivePriceCentsPerUnit 391  revenue 2,815,200
```

The 15% haircut is applied exactly once (460 × 0.85 = 391; 391 × 7,200 = 2,815,200).

3. Caller price attempt: `sell_spot` with `priceCentsPerUnit: 9999, price: 9999` returned:

```json
{"ok":false,"code":"INVALID_SALE","data":{"rejectionCode":"CALLER_PRICING_IGNORED","ignoredArgs":["price","priceCentsPerUnit"],"field":"price","reason":"spot price is engine-controlled"}}
```

## Verdict for this stage

**Working.**

- One canonical grade table, applied through `settledLotPriceCents` to the actual cash price.
- Caller prices are rejected rather than silently ignored.

## Notes

- The lot's book `valueCents` (`3,312,000` for both control and sample) does not reflect the downgrade; only settlement does. See [02-phi-breach.md](02-phi-breach.md) and [findings-and-fixes.md](findings-and-fixes.md) F-04.
