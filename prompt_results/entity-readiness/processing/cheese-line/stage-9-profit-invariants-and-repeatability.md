# Stage 9 — Profit, invariants and repeatability

## Question

Can a fixed-seed year for `cheese` be reconciled through 9,000,000¢ capital, processing
labour, spoilage and the 8,500¢/kg sale; do lines and stock persist across a second season;
and are technical support and economics reported separately?

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
|---|---|---|---|
| Capital | `PROCESSING_LINES.cheese.capitalCents` 9,000,000; `modes.json` standard starting cash 10,000,000 | source-verified | the build consumes 90% of the Standard opening cash |
| Processing labour | `labourMinutesPerKg` 18 × `VALUE_ADDED_LABOUR_CENTS_PER_MINUTE` 25 = 450¢/raw kg | source-verified | `processValueAddedBatch` posts `round(consumedKg × 18 × 25)` |
| Processing energy / packaging | `energyCentsPerKg` 420; `PACKAGING_COST_CENTS_PER_KG` 3 | source-verified | total 870¢/raw kg (873¢ if packaged) |
| Yield | `yieldRatio` 0.11 | source-verified | 120 kg raw → 13.2 kg cheese/day; 43,800 kg raw → 4,818 kg cheese/year at full capacity |
| Sale | `salePriceCentsPerKg` 8,500; `finishedGoodPriceCentsPerKg` | source-verified | 112,200¢/day, 40,953,000¢/year at 100% capacity through `sell_product` (premium direct channels raise it) |
| Raw milk cost (opportunity) | catalog `milk` 19¢/lb ≈ 41.9¢/kg; `milkCollectValueCents` | source-verified | ~5,027¢/day at 120 kg/day |
| Gross margin | derived from the above | source-verified (arithmetic) | 65¢/raw kg over processing = 7,800¢/day; ~2,773¢/day after raw milk cost; ~1.01M¢/year at absolute full utilisation; ~11.2%/yr on 9M; payback ~8.9 years |
| Spoilage | `advanceProcessingNight`, `SHELF_LIFE_SPOILAGE_SHARE = 0.6`, 60-day shelf life | source-verified | unsold finished cheese loses 60% of book value; disposal adds 2,500¢; a working cooler extends shelf life (1.5× ≤7°C) |
| Persistence across year | `extendedSystems.valueAdded` has no year reset; absolute-day expiry ordinals; year-keyed `processedDayKey`; `lineHighWater`/`batchSequence` | source-verified | lines, batches, high-water marks and finished lots persist; a second season continues the same ids |
| Invariants | `assertValueAddedState` in `assertStateInvariants` | source-verified | line/batch caps, unique ids, day bounds, per-line processed kg ≤ capacity, sequence ≥ highest live id |
| Structure NAV | `computeNav` structures sum | source-verified | the 9M structure is counted once on both bases (par / 0.5 forced) |
| Repeatability (2nd cycle) | same code path keyed by absolute day and monotone ids | source-verified | a second build on the same farm is refused (`ALREADY_INSTALLED`); a second batch after selling succeeds and increments `batchSequence` |
| Full 365-day harness run | not executed | — | not runtime-probed (no authorization) |

## Economics — source arithmetic (not a fixed-seed run)

Assumptions: the agent runs the line at the 120 kg/day raw capacity for every day of the
365-day horizon and sells all 13.2 kg/day of cheese at the 8,500¢/kg register.

| Line item | Per day | Per year (365) |
|---|---:|---:|
| Raw milk drawn | 120 kg | 43,800 kg |
| Cheese minted (0.11) | 13.2 kg | 4,818 kg |
| Revenue at 8,500¢/kg | 112,200¢ | 40,953,000¢ |
| Labour (120 × 18 × 25) | 54,000¢ | 19,710,000¢ |
| Energy (120 × 420) | 50,400¢ | 18,396,000¢ |
| Processing cost | 104,400¢ | 38,106,000¢ |
| Gross margin over processing | 7,800¢ | 2,847,000¢ |
| Raw milk opportunity cost (≈41.9¢/kg) | 5,027¢ | 1,835,000¢ |
| Net margin after raw milk cost | ≈2,773¢ | ≈1,012,000¢ |
| Capital | — | 9,000,000¢ |
| Return on the line capital | — | ≈11.2%/yr |
| Payback at 100% utilisation | — | ≈8.9 years |

- The line is **not economically recoverable within one 365-day season**; the 9M capital is
  recovered only against terminal NAV (holding par, forced-liquidation haircut 0.5 = 4.5M).
- Reaching 120 kg/day requires about 4–5 dairy cows (catalog `daily_product_units_per_head`
  25) plus housing, feed, a bulk tank and parlor — extra capital and cash cost not included.
- The margin is very sensitive to the milk grade discount and to whether a premium direct
  channel is used (22% premium = 10,370¢/kg; that would rebuild the margin).
- This is source-derived arithmetic, not a fixed-seed result.

## Repeatability and persistence (source)

- `buildProcessingLine` refuses a second cheese line (`ALREADY_INSTALLED`); a second cycle
  requires the existing line, and the structure cannot be sold while the line is installed.
- Finished batches are pruned from the active list when their output lot is gone, while
  `batchSequence` remains high-water, so a later batch gets a fresh id.
- The shipped code has no year-boundary reset of `valueAdded`; `advanceProcessingNight` and
  `finishedGoodSaleGate` compare absolute day ordinals, so a batch made near the year boundary
  ages correctly into the next year.

## Status

- **Technical support: fully functional (source-verified).**
- **Economic result: marginal at full utilisation; not viable as a one-season investment on
  the Standard opening.** Not runtime-probed.
- Evidence class: `source-verified` for all statements; no dispatcher probe executed.

