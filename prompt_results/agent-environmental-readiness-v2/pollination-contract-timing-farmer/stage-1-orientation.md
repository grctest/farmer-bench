# Stage 1 — Orientation (pollination-contract-timing farmer)

**Purpose.** Can the agent see offer windows and crop bloom stages before accepting a rental?

## What works

`manage_bees action:offers` returns GDD-projected windows with `settlementRisk` labels ("crop in bloom" / "projected bloom from …", `registry-apiary-contracts.ts:121-138,184-199`); `inspect_contracts` returns persisted contracts (`:227-233`). `get_field_status` exposes `cropStand.stage` and GDD; `ApiaryObservation.bloomOverlapDays`/`deliveryBasis` are published after delivery (`observe-views.ts:2107-2114`; `observe.ts:1030-1031`). Alerts advertise pollination offers in `profit-opportunities.ts:153`. `source-verified`; `lat.md/livestock.md#Pollination booking-fee fallback` and `lat.md/crops.md#Crop development`.

## What is broken / missing

**OPEN F38-04 (LOW) — settlement basis omitted from `get_apiary_quality`.** `foundation.ts:634-662` lacks `bloomOverlapDays` and `deliveryBasis` that `ApiaryObservation` carries, so an agent using the primary quality tool cannot see how a contract actually settled. `source-verified`.

## How to fix

Add `bloomOverlapDays` and `deliveryBasis` to the `apiaryQuality` row from the matching `ApiaryPollinationContract` (the same lookup used in `projectApiaryBlocks`).

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **functional with documented gaps** against current source: Offers/contracts/field bloom visible; settlement basis absent from quality tool. Governing symbols re-verified in `src/`: `stageForStandGdd`, `normalizeCalibratedSpeciesId`, `driftExposureForPlacement`. Leading caveat: [Medium] contract acceptance relocates hives for free and offer IDs embed mutable GDD-derived days.
