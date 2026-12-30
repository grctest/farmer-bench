# Stage 4 — Grade gate

## Scope

Does crossing the sample-grade threshold force `sample` in `effectiveGradeForLot` at
every outlet, ignoring a caller label?

## What the design docs promise

- `lat.md/crops.md#Engine-authoritative settlement` — `spotQuoteForLot` is the single
  pre-sale quote chain; a `sample`-grade lot always settles at the engine quote; a
  caller price above twice the quote is overridden.
- `lat.md/crop-operations.md#Hauling and storage` — at index 50 `effectiveGradeForLot`
  grades the lot `sample` at every grain outlet.
- `lat.md/marketing-channels.md#Elevator and freight` — `buildSettlementTicket` prices
  the load; the live grade discount is `gradeDiscountFromPriceCents`.
- `lat.md/events-markets.md#Markets and prices` — `sellSpotLot` settles a
  caller-supplied price at the authoritative grade-adjusted quote, and sample-grade
  lots always settle at the engine quote.

## What the code does (source-verified)

| Outlet | Grade authority | Uses effective grade? |
|---|---|---|
| `sell_spot` | `crop-quality.ts#settlementGradeCapForLot` | **only if crop has a published test-weight band** |
| `spotQuoteForLot` (quote readout, limit-order fills) | `drying.ts#effectiveGradeForLot` | yes |
| `settle_elevator` | `drying.ts#effectiveGradeForLot` → `buildSettlementTicket` | yes |
| `sell_direct` | `directSaleEffectiveGrade` → `effectiveGradeForLot` | yes |
| Night limit order fill | `spotQuoteForLot` → `effectiveGradeForLot` | yes |

Two structural problems:

1. `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` sets
   `suspect = band !== undefined && mycotoxinRisk >= threshold`, where `band` comes
   from `publishedTestWeightBandForCrop(cropId)`. That function resolves the crop via
   `marketCrop` (`winter_wheat` → `wheat`) while the grain-handling catalog profile
   uses `winter_wheat`. `publishedTestWeightBandForCrop('winter_wheat')` returns
   `undefined`, so the spot gate is disabled for winter wheat.
2. `src/farmbench/engine/drying.ts#effectiveGradeForLot` returns `'sample'`
   unconditionally once `risk >= 50`, even when the lot's persisted grade is worse
   than sample (e.g. `smoke_damaged`, 35% haircut). `settlementGradeCapForLot` avoids
   that upgrade with `sampleDiscount > persistedDiscount`, but `spotQuoteForLot` /
   limit fills do not.

A third defect closes the barley DON path: `cropQualityRefusal` returns code
`CROP_QUALITY_REFUSED` for barley DON ≥ 50, which is not a registered tool result
code; the dispatcher converts it to `HARNESS_ERROR`.

## Runtime evidence (runtime-probed)

`probes/probe-grade-gate.seed1.out` (seed 1, day 300, lot grade persistently
`US No. 1`; storage-sample state = 16% moisture, 30 °C, 60 h):

| Outlet | Code | Reported grade | Price/bu | Net |
|---|---|---|---|---|
| `sell_spot` (storage-sample wheat) | OK | **US No. 1** | **600** | 50,868c |
| `settle_elevator` (same lot) | OK | `sample` | 510 | 51,000c |
| `sell_direct` direct_csa (same lot) | OK | `sample` | 566 | 51,000c |
| `sell_spot` (DON-60 wheat) | OK | **US No. 1** | 510 | 50,872c |
| `settle_elevator` (DON-60 wheat) | OK | `sample` | 510 | 51,000c |
| `sell_direct` (DON-60 wheat) | OK | `sample` | 566 | 51,000c |
| `sell_spot` (DON-60 barley) | **HARNESS_ERROR** | — | — | 0 |
| `settle_elevator` (DON-60 barley) | **HARNESS_ERROR** | — | — | 0 |
| Night limit order fill (storage-sample wheat) | OK | filled at 510c (sample quote) | 510 | 50,074c |

- **Works:** `settle_elevator`, `sell_direct` and Night limit-order fills all grade
  the storage-sample wheat lot `sample` and pay the 510c sample quote regardless of
  the persisted `US No. 1` label; a caller-supplied price is rejected
  (`INVALID_SALE / spot price is engine-controlled`).
- **Broken at `sell_spot`:** the storage-sample wheat lot is reported `US No. 1`,
  `mycotoxinSuspect: false`, and pays **600c** (no sample haircut), a 90c/bu gap
  versus the elevator/direct on the identical lot. For a DON-60 wheat lot the cash is
  discounted (510c via `settledLotPriceCents`' DON rule) but the reported grade and
  `mycotoxinSuspect` remain wrong.
- **Broken for barley DON:** a barley lot at/above the DON reject threshold makes
  `sell_spot` and `settle_elevator` return a `HARNESS_ERROR` instead of a clean
  refusal; the lot cannot be settled through either outlet.
- **Quote-vs-settlement upgrade:** on a `smoke_damaged` lot whose storage risk is ≥50,
  `spotQuoteForLot` reports grade `sample` at 510c while `sell_spot` settles
  `smoke_damaged` at 390c. A resting limit order would fill at the `sample` quote
  (510c) despite the worse persisted grade (F-06).

## Status

- Evidence class: `source-verified` + `runtime-probed`
- Outcome: **gate works at elevator, direct and limit order; broken at spot for
  winter_wheat and broken (harness error) for barley DON refusals** (F-01, F-03, F-06)
