# Stage 5 — Residue holds (honey-humidity-storage farmer)

**Purpose.** Does a residue hold actually force processing to pause before a lot can be sold?

## What works

`honeyTradeBlocked` (`tools/livestock/registry-apiary-harvest.ts:36-59`) is the authoritative sale hold; every trade outlet calls it before cash/inventory moves, returning `HONEY_RESIDUE_VIOLATION` or `HONEY_WITHDRAWAL_ACTIVE` with an enabling tool. `harvestApiaryHoney` refuses harvest of honey still inside a withdrawal window (`registry-apiary-harvest.ts:83-104`). `manageBeesTreat` (`:449-725`) applies `forcedTreatmentCondemnedKg`/`forcedTreatmentStandingHit` (`operational-rule-helpers.ts:42-55,94-96`) when supers are on: honey zeroes, residue flag sets, loss is booked and standing drops 5; withdrawal is `mite_treatment_days + mite_post_treatment_withdrawal_days` (56 days in `apiary.json:20-21`). Runtime probe: `forcedTreatmentCondemnsLot(true) === true`, `forcedTreatmentStandingHit() === 5`. `get_bee_treatment_guard` surfaces `honeySaleBlocked`/`lotHoldActive` (`tools/livestock/bees.ts:60-83`). `source-verified` + `runtime-probed`; `lat.md/compliance-trade.md#Food safety`.

## What is broken / missing

No open finding. The hold is a real settlement gate, not a notice.

## How to fix

No fix required. (The former "sale-block date not surfaced" claim is resolved — the guard now reports `withdrawalDaysRemaining`/`lotHoldActive`.)

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **fully functional** against current source: Withdrawal/residue block sale across outlets. Works. Governing symbols re-verified in `src/`: `colonyWaterHaulCostCents`, `DROUGHT_DEARTH_SEVERITY`, `driftExposureForPlacement`. Leading caveat: [Medium] the food-safety read still uses stale moisture/purity field names and storage broadcasts one climate to all colonies.
