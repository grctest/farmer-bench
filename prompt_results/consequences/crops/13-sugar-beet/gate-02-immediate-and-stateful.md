# Gate 02 — Immediate and stateful

The first material effect of each omission mutates persisted stand, tare, sugar, clamp, work-order, inventory or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Skipped harvest past Nov 15 — gate focus: stand/tare/sugar mutation | source-verified — freeze/rot path consumes persisted stand | `src/farmbench/engine/crop-quality.ts#sugarBeetQuality` (sucrose 11–21%, tare 4–20%) |
| Machine scope predicate | source-verified — generic lifter fails scope, scoped lifter binds | `src/farmbench/engine/machinery.ts#checkMachineConfigure` / `registry-work-order-activation.ts` (`headerCoversCrop` refusal) |
| Value-factor band | source-verified — measured quality maps to capped factor | `src/farmbench/engine/crop-quality.ts#sugarBeetValueFactorForMeasuredQuality` (0.75–1.2 clamp) |
| Holding clock | source-verified — clamp days derive from lot clock stamps | `src/farmbench/engine/crop-quality.ts#rootHoldingDays` (10–30 day window) |
| Night decay writer | source-verified — one writer, capped cumulative loss | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Grade overlay | source-verified — harvest grade overlay persists on lot | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` |
| Frost / planting alerts | source-verified — soil-temperature and frost gates alert first | `src/farmbench/engine/timing-curves.ts#soilTemperatureGate`, `water-rights.ts#FROST_CROP_HARDINESS_C` (`sugar_beet: 2`) |
| Replant economics | source-verified — replant trigger and cost bound recovery | `src/farmbench/engine/timing-curves.ts#replantTriggered` / `#replantEconomics` |
| Settlement path | source-verified — factor flows to graded settlement | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` → `elevator.ts#buildSettlementTicket`, `grade-discounts.ts#GRADE_DISCOUNTS` |
| Strict-contract set | committed-artifact — only potato/pumpkin are strict-sale | `src/farmbench/engine/timing-curves.ts#CONTRACT_SALE_STRICT_CROPS`; beet settles `spot_fallback` |

Verdict: Fully functional

Evidence class: source-verified
