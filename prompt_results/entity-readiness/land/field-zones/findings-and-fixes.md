# Findings and fixes — field zones

Re-derived from commit `04d291f4c`.

## ZONE-A — Medium [source-verified] — `zoneStandPlanterParity` has no live caller

- Where: `src/farmbench/engine/crop-zones.ts:576` (exported; grep finds no other reference outside tests).
- Why: a stand/planter parity check that nothing calls is not an implemented guard; a mismatch between planned and planted zone state can go unnoticed.
- Fix: call it from `plantZone`/`validateZonePlant` (or the zone commit path) and return a specific rejection; otherwise delete it.
- Positive regression: a planter width that cannot realize the zone layout is refused with a named code.
- Negative regression: a valid layout plants unchanged.

## ZONE-B — Medium [source-verified] — zone history can lag the merged field view

- Where: `src/farmbench/engine/field-history.ts#mergeFieldZoneHistoriesToField` (latest record per year wins) versus `withZonedHistory` appends.
- Why: rotation memory read at field level can miss the newest zone season.
- Fix: merge at read time from the authoritative zone store, or assert equality after every write.
- Positive regression: a zone harvest is visible to the next planting decision the same season.
- Negative regression: the four-season cap still drops the oldest entry.

## ZONE-C — Low [source-verified] — no field/zone mirror invariant

- Where: `src/farmbench/engine/state/invariants-extra.ts:2169` checks zone-series order, dedup and cap, but not that the merged field series equals the zone series.
- Fix: add the mirror equality check.
- Positive regression: after a zoned harvest, field and merged zone series agree.
- Negative regression: a tampered field series fails the sweep.

## Prompt notes

- L-05 unwired history helpers: `zoneStandPlanterParity` is one confirmed instance (ZONE-A).
- L-01 private constants and L-06 are partially confirmed above; no ordering/dedup defect was found in the zone series itself.
- No fixed-seed economics evidence.
