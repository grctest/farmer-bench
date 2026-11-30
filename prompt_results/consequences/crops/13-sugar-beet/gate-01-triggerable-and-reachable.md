# Gate 01 — Triggerable and reachable

Every sugar-beet omission (late planting, skipped harvest, mistimed defoliation, generic lifter, overlong/unprotected clamp, coop refusal) is reachable through public tools, not flag prose.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Late planting (plant_crop, day 150) — gate focus: planting-window trigger | source-verified — day-150 attempt enters completion path | `src/farmbench/engine/timing-curves.ts#finalPlantingCoverage` / `FINAL_PLANTING_DAYS` |
| Availability predicate | source-verified — machine/crop scope predicate gates binding | `src/farmbench/engine/machinery.ts#headerCoversCrop` + `src/farmbench/tools/registry/machinery-configure.ts` |
| Harvest completion handler | source-verified — harvest completion prices contract mode | `src/farmbench/engine/crop-completion-harvest.ts` / `contractCovered ? 1 : CONTRACT_FALLBACK_FACTOR` |
| Engine mutation | source-verified — stand GDD/stage advances per climate day | `src/farmbench/engine/phenology.ts#advanceStandDayWithClimate` |
| Scheduler / Night caller | source-verified — nightly stored-quality writer, single choke | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (0.95 cumulative-loss cap) |
| Persisted state | source-verified — stand, lot, clamp and work-order rows mutate | field `cropStand`, `InventoryLotState`, clamp lot `storageQuality` |
| Observation / alert | source-verified — clamp window alert names enabling tool | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus` + `rootHoldingAlerts` (`enablingTool: sell_spot`) |
| Recovery action | source-verified — paid clamp protection, bounded once-only | `src/farmbench/tools/registry/storage.ts#protectClampPaid` (`PROTECT_CLAMP_COST_CENTS` 1,200) consumes `crop-quality.ts#protectClampLot` (+0.1 storability, 0.95 cap) |
| Buyer / disposal gate | source-verified — priced 0.8x fallback, no hard gate, no mint | `src/farmbench/engine/timing-curves.ts#contractSaleMode` / `#CONTRACT_FALLBACK_FACTOR` (0.8); `CONTRACT_GATED_CROPS` is an alias of `#CONTRACT_DISCOUNTED_CROPS` |
| Ledger / NAV + invariants | source-verified — once-only posting, dual NAV, invariant gate | `src/farmbench/engine/ledger.ts#postLedgerEntry`, `scoring.ts#computeNav` / `#forcedLiquidationNav`, `state/invariants.ts#assertStateInvariants`; dispatch `TOOL_REGISTRY` → `providerVisibleTools` → `availableToolsForState` → `validateToolArgs` → `invokeTool` → `runTick` → `buildObservation` |

Verdict: Fully functional

Evidence class: source-verified
