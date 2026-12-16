# Findings and fixes - dairy cow and milk

All findings **source-verified**; no runtime probe. Shared findings also in
`01-beef-cow-calf/findings-and-fixes.md`.

## Resolved since prior audit

- Warm-tank sale bypass by averaging: **resolved**. `milkOutletBlock` reads
  `#headWeightedTankTempC`, deliberately unclamped, and `#tankDumpShare` grades the block.
- Bulk-tank occupancy pounds-vs-litres: **resolved**. `#bulkTankOccupancyLitres` converts units to
  litres from unsold milk plus herd buckets, so a sale frees space.
- Manure handling wage for dairy: **still open** (DY-01).
- Disposal compounding escalation: **still open** (DY-02).

## DY-01 (Medium) - Manure handling wage is not posted for dairy herds

- **Where**: `src/farmbench/engine/livestock-tick.ts` Night block (swine-only guard); constant
  `src/farmbench/engine/livestock-constants.ts#MANURE_HANDLING_CENTS_PER_HEAD_DAY`.
- **Evidence**: dairy manure accrues but the published per-head wage is not charged.
- **Ledger/NAV effect**: understated dairy upkeep.
- **Fix**: charge every species with positive head, or publish the exemption.
- **Positive regression**: swine unchanged. **Negative**: dairy herd posts the wage.

## DY-02 (Medium) - Disposal compounding is one-shot per death movement

- **Where**: `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding`;
  caller `src/farmbench/engine/finance/lifecycle-night.ts`.
- **Evidence**: settled keys skip later Nights even as `daysLate` grows; the
  `enableDisposalCompounding` field is never read.
- **Fix**: post the per-day delta and read/remove the flag.
- **Positive regression**: first Night charges. **Negative**: next Night charges the delta; replay
  charges zero.

## DY-03 (Low) - Freestall pen-cleaning is not a care reason

- **Where**: `src/farmbench/engine/care.ts#penCleaningDueDays` (feedlot-only).
- **Evidence**: bedding staleness is reported generically, but the pen-cleaning reason and species
  alert never fire for dairy.
- **Fix**: remove the species guard or add a dairy interval.
- **Positive regression**: feedlot unchanged. **Negative**: dairy pen with stale bedding raises
  `pen_cleaning_due`.
