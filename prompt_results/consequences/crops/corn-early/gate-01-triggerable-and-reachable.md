# Gate 1 — Triggerable and reachable (corn_early)

Verdict: **Pass (source-derived; not re-probed).**

- Plant/late-plant: `plant_field` is public (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is non-blocking. The hybrid has its own calibrated window `CALIBRATED_PLANTING_WINDOWS.corn_early` = days 105–125 with a 10 °C soil gate (`src/farmbench/engine/timing-curves.ts:321-330`), resolved through `calibratedPlantingCropForCrop`.
- Frost/chill: `plantingFrostStandFails` (`work-order-planning.ts:356`) and `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`) are shared; a chill/frost at V5–VT is reachable through weather.
- Disease: `advancePestPressure` runs each tick (`src/farmbench/engine/agronomy.ts:940`); skipping a labelled fungicide is a public omission.
- No harvest: harvest is agent-initiated (`createHarvestWorkOrder`); the earlier Oct 15 window end is a catalog fact.
- Damp bin: `store_grain`/`manage_storage` plus `binEntryAllowed` bound to storage state (`src/farmbench/engine/infrastructure-assets.ts:2137`).

Persisted state: stand, `infectionPressure`, inventory lot. Observation: field/grain alerts. Recovery: replant, spray, drying. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.
