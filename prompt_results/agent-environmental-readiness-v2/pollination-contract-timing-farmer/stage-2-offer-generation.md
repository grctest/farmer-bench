# Stage 2 — Offer generation (pollination-contract-timing farmer)

**Purpose.** Are offers generated with real timing, and from what window?

## What works

`pollinationOffers` (`tools/livestock/registry-apiary-contracts.ts:67-216`) enumerates fields with pollination-sensitive stands, computes daily GDD via `gddForDay` using seeded `weatherForRunDay` (`:87-101`), and projects start/end offsets from `gddTarget * 0.5…0.7` (`:102-116`). It publishes `fieldId`, `cropId`, `acres`, `requiredHives`, `observationOnly` (if the window already started) and a `settlementRisk` basis (`:121-138,184-199`). The nectar-season window (`apiary.json:14-15`) is only a fallback when no field stands exist (`:202-215`). `stageForGdd` from `phenology.ts:433` labels the current stage. `source-verified`; `lat.md/crops.md#Crop development`.

## What is broken / missing

No open finding that offers ignore crop flowering — that prior gap is resolved. The observationOnly/stale-offer handling (F38-03) is the caveat: the window is GDD-derived and shifts as the season advances.

## How to fix

No offer-generation fix required beyond F38-03 (stable identity).

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: GDD-projected crop bloom windows; nectar fallback only without fields. Governing symbols re-verified in `src/`: `stageForStandGdd`, `normalizeCalibratedSpeciesId`, `driftExposureForPlacement`. Leading caveat: [Medium] contract acceptance relocates hives for free and offer IDs embed mutable GDD-derived days.
