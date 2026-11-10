# Implementation Holes — Remaining Work (Round 1)

**Status:** all Round-1 mechanics are implemented and tested; only the
calibration/evidence items below remain. Implemented sections were removed on
2026-11-09.

## Remaining

1. **Calibration and external review.** Seed/chemical/equipment-lease rates,
   planting slopes, stress thresholds, pest drift, caps and packing prices are
   still `provisional`/`low-confidence`. Bulk/bag seed pricing needs a packaging
   model, and Plan 24 §12.2 pilot bands plus the M13-10 external review are
   still outstanding.
2. **Realities matrix completion (M8-11).** The generated matrix is current at
   211 entries, but 47 active realities remain unmapped and 17 are
   deferred/excluded. Remap the remaining active rows to handlers/tests or
   record a reviewed deferral.
