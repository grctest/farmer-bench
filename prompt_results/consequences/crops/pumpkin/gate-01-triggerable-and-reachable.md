# Gate 1 — Triggerable and reachable (pumpkin)

Verdict: **Pass (source-derived; not re-probed).**

- Plant outside window: `plant_field` is public (`src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is non-blocking. Pumpkin has a calibrated 12 °C soil gate (`plantingWindowsForCrop` pumpkin note, `work-order-planning.ts:240-245`).
- Frost exposure: `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`) plus `pumpkinFrostInjuryPct` (`src/farmbench/engine/crop-quality.ts:2166`) reached from `harvestQualityOverlay` (1415).
- Skipped hand-pick: harvest is agent-initiated (`createHarvestWorkOrder`).
- Warm/chilled holding: `store_grain`/`manage_storage` for produce plus `produceHoldingLoss` (`src/farmbench/engine/crop-quality.ts:784-840`, caller `src/farmbench/tools/registry/storage.ts:3145`).
- Buyer refusal: `contractSaleRefusal` + `saleRefusalFor` (`src/farmbench/engine/market-sale-paths.ts:118-132`).

Persisted state: stand, fruit lot, holding quality, field history. Observation: field/storage status. Recovery: replant, salvage, re-pick, sort, re-cool, diversion. Buyer/disposal: `settledLotPriceCents`, `disposeFlowerLot`/shared disposal. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.
