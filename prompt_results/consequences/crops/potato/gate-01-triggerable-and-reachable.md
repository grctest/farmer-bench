# Gate 1 — Triggerable and reachable (potato)

Verdict: **Pass (source-derived; not re-probed).**

- Plant outside window: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is non-blocking; `FINAL_PLANTING_DAYS` includes potato (day 140) through `finalPlantingCoverage`.
- Blight/frost: `potatoBlightPressure` (`src/farmbench/engine/crop-quality.ts:65`) driven by weather and skipped sprays; `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`).
- Machine misuse: `plant_field`/`harvest_field` bind machines; `headerCoversCrop` and `checkMachineConfigure` (`src/farmbench/engine/machinery.ts`) enforce crop scope.
- Cure/cellar: `store_root_crop` (`src/farmbench/tools/registry/storage.ts#storageToolEntries`) with `potatoCureOutcome` (`crop-quality.ts:139`) and `rootHoldingDays` (361).
- Clamp protection: `protectClampLot` (`crop-quality.ts:2557`) via `protectClampPaid` (`src/farmbench/tools/registry/storage.ts`).
- Buyer refusal: `contractSaleRefusal`/`saleRefusalFor` (`src/farmbench/engine/market-sale-paths.ts`).
- Next-season plow: `PLOW_OBLIGATION_HISTORY_MARKERS.potato` (`src/farmbench/engine/field-history.ts:785`), resumed by `plowObligationResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts`).

Persisted state: stand, blight pressure, cure/cellar lot, plow obligation. Observation: field/storage alerts. Recovery: replant, spray, re-dig, re-cure, sort, cool cellar, cull, plow. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.
