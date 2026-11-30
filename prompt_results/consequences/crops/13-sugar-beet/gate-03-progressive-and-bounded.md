# Gate 3 — Progressive and bounded (sugar beet)

GDD shortfall, sucrose decay, tare rise and clamp rot worsen under explicit clamps and integer tonnes, except for the helper-only clamp seam.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Holding a clamp past the window and late planting are reachable through public orders. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY` |
| Registration/availability predicate | No predicate interrupts the decay path once the lot is stored. | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Handler | Harvest completion stamps `storageQuality`; nightly pass advances it. | `src/farmbench/engine/crop-completion-harvest.ts#harvestToInventory` |
| Engine mutation | Sucrose/tare clamped to 11–21% / 4–20%; value factor clamped to 0.75–1.2; cumulative stored loss capped at 0.95. | `src/farmbench/engine/crop-quality.ts#sugarBeetQuality`, `src/farmbench/engine/crop-quality.ts#sugarBeetValueFactorForMeasuredQuality`, `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Scheduler/Night caller | `advanceStoredCropQuality` is the single nightly shrink writer; zero-quantity lots are dropped. | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Lot quantity stays integer tonnes; grade and `storageQuality` degrade monotonically while held. | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` |
| Observation/alert | `rootHoldingAlerts` reports elapsed vs window days once exceeded. | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | MISSING — no paid clamp-protection action located that improves the persisted clamp condition once. Recovery is sale/diversion only. | MISSING — clamp-protection work order |
| Buyer/disposal gate | Decayed grade flows into `settledLotPriceCents` through the same discount table. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`, `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Shrink posts through the single writer; no double-charge path. | `src/farmbench/engine/ledger.ts#postLedgerEntry` |

Progression notes: late planting misses the 1,550 GDD target via `calibratedPlantingYieldFactor` and `FINAL_PLANTING_VOID_FACTOR` (0.7); crusting loss via `crustingEmergenceLossFraction`. The 10–30 day clamp window has `rootHoldingWindowStatus` as its only live consumer; `sugarBeetStorability` and `rootHoldingDays` are non-exported helpers, so the decay curve behind the status cannot be tested or recovered through a public path.

Verdict: Partially functional
Evidence class: source-verified
