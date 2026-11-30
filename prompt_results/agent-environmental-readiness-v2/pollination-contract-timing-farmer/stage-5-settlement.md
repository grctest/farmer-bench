# Stage 5 — Settlement (pollination-contract-timing farmer)

**Purpose.** Does aligned flowering pay the full fee, and does settlement actually fire?

## What works

At contract `endDay` Night (`bees.ts:1459-1601`), `deliveredColonyIds` requires a seam field with a live stand (`stage !== 'failed'`), `pollinationSensitivity > 0`, `flowering` via `stageForGdd` and `bloomOverlapDays > 0`, plus a living colony (`:1468-1491`). `feeFactor = (1 - fallout.feeDockShare) * forageScale * coverage` (`:1531-1536`), and `settlementCents = round(fee * fulfilledColonies * feeFactor)` (`:1538-1547`). Ledger posts cash/custom_work or contractor expense (`:1613-1650`), standing is credited on delivery (`:1654-1669`), and `deliveryBasis` records the exact basis (`:1559-1566`). `source-verified`; `lat.md/livestock.md#Pollination booking-fee fallback`.

## What is broken / missing

No open finding. Settlement is a real state/ledger mutation.

## How to fix

No fix required.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Full fee only with live flowering delivery. Works. Governing symbols re-verified in `src/`: `stageForStandGdd`, `normalizeCalibratedSpeciesId`, `driftExposureForPlacement`. Leading caveat: [Medium] contract acceptance relocates hives for free and offer IDs embed mutable GDD-derived days.
