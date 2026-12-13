# Stage 4 - Settlement

Does `maltingBarleySettlementCents` pay the contract price in spec and the feed
price out of spec?

## What works

- `maltingBarleySettlementCents` (`src/farmbench/engine/specialty-contracts.ts:500-522`)
  pays `quantity * contractPrice` when `specsMet`, else
  `quantity * max(0, feedPrice - clampedDiscount)`, with the discount clamped to
  40 c/bu.
- It has two live callers: the specialty outlet
  (`src/farmbench/tools/registry/markets-specialty.ts:1555`, posted at `:1562`
  through `postSpecialtySettlement`, `:1800-1822`) and the elevator outlet
  (`src/farmbench/tools/registry/logistics.ts:1831`), so it is not advisory.
- The specialty branch is reachable only through a persisted signed
  `malting_barley` contract (`markets-specialty.ts:1423-1424`), and caller spec
  fields are echoed as ignored (`:1438-1442`).

## What is broken or missing

- **The receipt misreports the settlement.** The posted payable is
  `maltingSettlementCents`, but the response sets
  `settlementCents: amount` - the commodity `contractSettlementCents`
  (`markets-specialty.ts:1352-1356`, `:1575`) - and also reports
  `ipSettlementCents` (`:1585`). An agent verifying the premium in posted cash
  sees the wrong number.
- **In-spec and out-of-spec can both be selected by stale state.** `specsMet`
  requires `harvestedGrade === 'malting'` and `qualityMet` from the harvest
  report, plus `claim.specsMet` (`markets-specialty.ts:1483-1493`). Germination
  in the claim comes from `report.germinationPct` (seed-derived at harvest,
  `crop-completion-harvest.ts:756`, `1386`), not `lot.germinationPct`, which
  storage decay updates (`crop-quality.ts:1519-1585`). The shared settlement
  refusal can downgrade the lot for low stored germination while the malting
  claim still passes on the old report.
- **No spec band on the malting terms row.** The 9-12.5%, 13.5% and 95%
  thresholds live in `MALTING_PROTEIN_BAND_PCT` and inline literals
  (`markets-specialty.ts:1456-1457`, `1506-1507`); a catalog/terms-driven band would keep them in one place.

## How to fix

1. Return the posted figure: `settlementCents: maltingSettlementCents`, and add
   `commoditySettlementCents: amount`.
2. Use `lot.germinationPct` (or the maximum of stored and report values) in
   `maltingContractClaimStatus`, and re-run `maltingBarleyQuality` with current
   lot moisture/germination at settlement.
3. Put the spec band on the terms row and read it in both places.
