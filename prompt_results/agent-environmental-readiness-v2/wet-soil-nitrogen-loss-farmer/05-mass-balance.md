# Mass-balance reconciliation

## Scope

Applied N minus uptake, export, and losses versus the measured pool.

## Design intent

`lat.md/crops.md#Soil` says `nutrientMassBalance` reconciles pools and `SOIL_NITROGEN_BASELINES` anchors them. `lat.md/nutrient-herd-detail.md#Timing and retention` says `nitrogenRetentionForApplication` composes fall, split and incorporation factors. The lens expects the agent to reconcile applied N against mineralisation, denitrification and leaching.

## What works

- `nutrientMassBalance` and `assertNutrientMassBalance` exist and are correct on both the flux-object and scalar overloads; the assertion is now called inside `updateSoilWithFlux` (resolved from the matching audit).
- Runtime probes confirm conservation: over a year the mass-balance residual is `-1.8e-12 kg/ha` (probe P3).
- `nitrogenProcessLedger` (`mineralizedKgHa`, `denitrifiedKgHa`, `leachedKgHa`, `events`, `tickKey`) records the soil-water flux trio and is exposed by `get_nitrogen_balance` (`seasonMineralizedKgHa`, `seasonDenitrifiedKgHa`, `seasonLeachedKgHa`, `processEvents`).
- `get_fertilizer_applications` returns completed applications (`yearIndex`, `day`, `fieldId`, `productId`, `rateLbPerAcre`, `acres`, `quantityLb`).

## What is broken or missing for an AI agent

1. **No closing residual is computed or exposed.** No tool subtracts applied N, uptake and losses from the change in the measured pool and reports the difference. The agent must join `get_fertilizer_applications`, `get_nitrogen_balance` and (for zone fields) invisible `zoneSoils` by hand. The ledger only covers the `updateSoilWithFlux` losses; it has no opening/closing balance.
2. **Application-time retention losses are invisible.** `nitrogenRetentionEfficacyForOrder` multiplies the persisted wet-spring factor, the split-N stage factor (0.67 single pre-plant pass, 0.75 same-stage split, 1.0 genuine split) and the urea incorporation factor (0.8 / 0.55) before the N enters the pool. `get_fertilizer_applications` records the booked quantity (4,000 lb) not the credited N (4,000 × 0.67 × 1.0 ≈ 2,680 lb on a pre-plant pass). The reconciliation therefore never closes from the tools alone.
3. **The zoned commit splits the budget.** `crop-zone-commit.ts` (fertilize branch) writes `field.zoneSoils` via `writeZonePlots` and never aggregates back to `field.soil`; every readout and the field-level `applyCropNutrientUptake` read `field.soil`. Probe P4: after a completed 100 lb/ac pass, both zones' nitrate rose 55 → 130.1 but `field.soil.nitrateNitrogenKgHa` stayed 55 and `get_field_status`/`get_nitrogen_balance` reported the unchanged pool.
4. **Inventory is under-consumed on zoned commits.** `consumeFertilizer` in `crop-zone-commit.ts` computes `zoneAcres = order.zones?.find(...)?.acres ?? 1`; a whole-field fertiliser order has no `zones` array (probe P4: order keys have no `zones`), so each zone consumed `100 lb × 1 ac` instead of `100 lb × 20 ac`. Probe P4: inventory went 100,000 → 99,800 lb while the application record says `quantityLb: 4000`. That is a 20× under-charge on a 40-ac field.
5. **`applyNutrients` / `applyFertilizerWorkOrder` do not assert mass balance.** `applyFertilizerWorkOrder` calls `applyNutrients` and never `assertNutrientMassBalance`, so a bad application is not caught at the application boundary (the assertion only runs in `updateSoilWithFlux`).
6. **The ledger is per-field, not per-zone**; zone soils carry no `nitrogenProcessLedger`, so per-zone losses cannot be reconciled after a zoned agronomy tick.

## Exact fixes

- Add a `get_nitrogen_account` (or extend `get_nitrogen_balance`) in `src/farmbench/tools/registry/observability.ts` returning: `openingTotalNKgHa`, `appliedNGrossKgHa`, `appliedNCreditedKgHa`, `cropUptakeNKgHa`, `exportNKgHa`, `mineralizedKgHa`, `denitrifiedKgHa`, `leachedKgHa`, `closingTotalNKgHa`, `residualKgHa` and a `reconciled` boolean. Use `nutrientMassBalance` as the single authority.
- `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder` and `src/farmbench/engine/soil.ts#applyNutrients`: record the gross-vs-credited retention (from `nitrogenRetentionEfficacyForOrder`) and call `assertNutrientMassBalance` around the application.
- `src/farmbench/tools/registry/observe.ts#get_fertilizer_applications` (or the application record type): include `quantityAppliedLb`, `nitrogenRetentionFactor`, `quantityCreditedLb`.
- `src/farmbench/engine/crop-zone-commit.ts` (fertilize branch): fix `consumeFertilizer` to take the zone acres from the field's `zones` (match by `zoneId` in `field.zones`) instead of `order.zones ?? 1`.
- `src/farmbench/engine/crop-zone-commit.ts#writeZonePlots`: recompute `field.soil` as the acreage-weighted blend of `zoneSoils` (or make every field read and the whole-field nutrient uptake read `zoneSoils`), so the reconciliation closes.
- Persist a `nitrogenProcessLedger` on each `zoneSoils` entry (or a per-zone ledger map) so zoned losses are auditable.

## Evidence

- `runtime-probed` P3, P4 (see [verification.md](verification.md)).
- `source-verified`: `src/farmbench/engine/soil.ts#nutrientMassBalance`, `#assertNutrientMassBalance`, `#updateSoilWithFlux`, `src/farmbench/engine/crop-zone-commit.ts` (consumeFertilizer, writeZonePlots), `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`.
