# Stage 4 — Timing alignment (pollination-contract-timing farmer)

**Purpose.** Can the agent tell whether the rental window overlaps actual crop flowering?

## What works

Each tick, `contractsWithOverlap` increments `bloomOverlapDays` for an accepted contract when any assigned colony's seam field is in `floweringFieldIds` (`bees.ts:1352-1372`). `floweringFieldIds` uses `stand.stage === 'flowering'` or `stageForGdd(stand.gddAccrued, stand.gddTarget) === 'flowering'` (`:897-912`). `ApiaryObservation` publishes `bloomOverlapDays` and `deliveryBasis` for the agent (`observe-views.ts:2107-2114`). Offers advertise `settlementRisk` from the same GDD stage (`registry-apiary-contracts.ts:117-138`). `source-verified`; `lat.md/crops.md#Crop development`.

## What is broken / missing

No open finding. Flowering stage is genuinely consulted; an agent can see the overlap count.

## How to fix

No fix required (F38-03 makes the offer identity, not the alignment logic, the weak point).

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: `stageForGdd` consulted; overlap counted. Works. Governing symbols re-verified in `src/`: `stageForStandGdd`, `normalizeCalibratedSpeciesId`, `driftExposureForPlacement`. Leading caveat: [Medium] contract acceptance relocates hives for free and offer IDs embed mutable GDD-derived days.
