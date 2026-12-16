# Gate 1 — Triggerable and reachable (sugar_beet)

Verdict: **Pass (source-derived; not re-probed).**

- Plant outside window: `plant_field` (public, `src/farmbench/tools/registry/field-work.ts#fieldWorkToolEntries`); `outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) is non-blocking; `FINAL_PLANTING_DAYS` includes sugar beet (day 130) via `finalPlantingCoverage`.
- Frost/freeze: `evaluateCropKillGates` (`src/farmbench/engine/crop-kill-gates.ts`) plus `rootFrostExposureLossPct` (`src/farmbench/engine/crop-quality.ts`, 0.5%/sub-zero °C capped 5%).
- Defoliation/lift: work orders exist; machine scope via `headerCoversCrop`/`checkMachineConfigure` (`src/farmbench/engine/machinery.ts`).
- Clamp hold/protection: `store_root_crop` (`src/farmbench/tools/registry/storage.ts#storageToolEntries`), `rootHoldingDays`/`rootHoldingWindowStatus` (`src/farmbench/engine/crop-quality.ts:361`), `protectClampLot` (2557) via `protectClampPaid`.
- Coop refusal: `contractSaleRefusal`/`saleRefusalFor` (`src/farmbench/engine/market-sale-paths.ts`).
- Next-season plow: `PLOW_OBLIGATION_HISTORY_MARKERS.sugar_beet` (`src/farmbench/engine/field-history.ts:786`), resumed by `plowObligationResumeDecision` (`src/farmbench/engine/scheduler/carry-over.ts`).

Persisted state: stand, root/clamp lot, sugar/tare, plow obligation. Observation: field/storage/coop alerts. Recovery: replant, re-schedule defoliation, re-lift, clamp protection, sort, feed diversion, plow. Buyer: `settledLotPriceCents`. Ledger/NAV: `postLedgerEntry`, `computeNav`. Evidence: source-verified.
