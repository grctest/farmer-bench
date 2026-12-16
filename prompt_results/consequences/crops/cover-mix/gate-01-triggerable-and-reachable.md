# Gate 1 — Triggerable and reachable (cover_mix)

Verdict: **Pass (source-derived; not re-probed).**

- Interseed/plant: `plant_intercrop` (`src/farmbench/tools/registry/intercropping.ts#intercroppingToolEntries`) and `plant_field` for the standalone cover; `plantingWindowsForCrop`/`outsideCatalogWindowWarning` (`src/farmbench/tools/work-order-planning.ts:267`) expose the Sep 1–Oct 5 window.
- Terminate: `terminate_intercrop` (`src/farmbench/engine/intercropping.ts:427`) and the work-order termination path; `COVER_TERMINATION_CROP_IDS` includes `cover_mix` (`src/farmbench/tools/registry-work-orders.ts`); `coverTerminationReady` (478) gates minimum age 30 days (`INTERCROP_MIN_TERMINATION_AGE_DAYS`, 88).
- Graze: `graze_cover_crop` (`src/farmbench/tools/registry/intercropping.ts`) → `grazeCoverCrop` (`intercropping.ts:250`) with paddock rest and minimum residual forage (`MIN_COVER_FORAGE_KG_HA = 800`, 97).
- Attempted sale: `sell_spot`/`settle_elevator`/`sell_product` route cover lots through `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`), which refuses an unsellable crop (`unsellableCropRefusal`, 144), and `harvestToInventory` refuses cover-crop handling at the lot-mint choke point (`src/farmbench/engine/harvest.ts` ~810).

Persisted state: intercrop record, residue, `weedSeedbank`, soil N, service-credit ledger memo. Observation: `intercropAlerts` (`intercropping.ts:510`). Recovery: late termination, mowing, grazing, residue management, re-seed. Buyer/disposal: none valid. Ledger/NAV: `postLedgerEntry`, `soilServiceCreditCents` (`src/farmbench/engine/scoring.ts:1157`). Evidence: source-verified.
