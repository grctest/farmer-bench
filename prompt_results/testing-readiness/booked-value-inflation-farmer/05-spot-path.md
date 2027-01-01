# Settlement path: `sell_spot` (spot elevator outlet)

## Purpose of this path

Bushel-denominated elevator spot sale. `sell_spot` settles the explicitly named
lot at the engine quote, derived by `settledLotPriceCents` and
`qualityAdjustedPriceCents`.

## Design and code anchors

- `lat.md/events-markets.md#Markets and prices` — `sell_spot` settles the graded
  lot by id; a caller-supplied price settles at the authoritative quote.
- `lat.md/crop-operations.md#Storage logistics and market settlement` — outlets
  price one persisted lot quality.
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts` — `sell_spot`.
- `src/farmbench/engine/markets.ts#sellSpotLot`,
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`.

## Evidence class

`runtime-probed` (seed `1`, evening phase) and `source-verified`.

## Probe sequence and results

Baseline: 100 bu corn lot, `valueCents` 1e12, quote 460 c/bu. `sell_spot`
declares phase `E`, so the probe advanced to evening via `end_phase`.

| Case | Call | Code | Observed |
|---|---|---|---|
| Caller price/floor | `priceCents: 1e9`, `valueCents: 1e9`, `grade: "A"` | `INVALID_SALE` | `rejectionCode: CALLER_PRICING_IGNORED`, `ignoredArgs: ["priceCents","valueCents"]`, `cashDelta: 0` |
| Inflated booked value | `crop: corn`, `lotId`, `quantity: 100` | `OK` | `effectivePriceCentsPerUnit: 460`, `grossRevenueCents: 46,000`, `frictionCents: 115`, `cashDelta: 45,885` |
| State grade `sample`, caller `grade: "US No. 1"` | `grade: "US No. 1"` | `OK` | applied `grade: "sample"`, `effectivePriceCentsPerUnit: 391`, `grossRevenueCents: 39,100`, `cashDelta: 39,002` |
| Book below quote | `valueCents: 10,000` | `OK` | `effectivePriceCentsPerUnit: 100`, `grossRevenueCents: 10,000`, `cashDelta: 9,975` |
| Quoted crop absent | unknown crop | `INVALID_SALE` | "no current spot quote is available", `cashDelta: 0` |

Caller price is rejected **before** any lot consumption or ledger write, so a
forged spot price cannot even reach `sellSpotLot`. In the successful calls the
clamp inside `sellSpotLot` re-derives the authoritative quote for sample-grade
lots.

## Verdict

**Pass.** Spot never exceeds the graded engine quote; a forged floor is rejected
and echoed.

## Observability note

When a caller passes `grade: "US No. 1"` on a `sample` lot, the response applies
`sample` but does not list `grade` in `ignoredArgs`. See
[findings-and-fixes.md](findings-and-fixes.md) F1.

### Post-implementation note (2026-12-30)

The caller `grade` label is now echoed in `ignoredArgs` by `sell_spot` (F1
implemented); the same response applies the persisted `sample` grade. See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).
