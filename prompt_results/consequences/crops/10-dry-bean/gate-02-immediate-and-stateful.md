# Gate 02 — Immediate and stateful (dry bean)

Gate statement: the first material dry-bean effect mutates persisted stand, pathogen-pressure, moisture, grade, work-order, inventory or liability state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest creates inventory lot with moisture/grade | `src/farmbench/engine/harvest.ts#harvestToInventory` |
| Registration/availability predicate | Args normalized and validated before mutation | `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` |
| Handler | Dispatcher commits next state or rolls back | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Harvest overlays quality; planting applies soil-temp and crusting gates | `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, `src/farmbench/engine/timing-curves.ts#soilTemperatureGate`, `#crustingEmergenceLossFraction` |
| Scheduler/Night caller | Wet-holding clocks start at harvest and advance nightly | `src/farmbench/engine/drying.ts#withWetHoldingClockAtHarvest`, `src/farmbench/engine/storage-logistics.ts#advanceWetHoldingClocks` |
| Persisted state | Lot moisturePct, wetHoldingHours, grade persist; stand stage/GDD persists | `src/farmbench/engine/phenology.ts#stageForStandGdd`, `#advanceStandDayWithClimate` |
| Observation/alert | Grain risk readout derives mycotoxin and heating from persisted lot | `src/farmbench/engine/drying.ts#grainStorageRiskReadout`, `#mycotoxinRiskIndex` |
| Recovery action | Aeration and drying mutate lot moisture/hours at cost | `src/farmbench/engine/drying.ts#aerateGrainLot`, `#dryGrainLot` |
| Buyer/disposal gate | Grade discount reads persisted grade, not caller label | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS` |
| Ledger/NAV settlement | Harvest, drying fuel and spoilage post once | `src/farmbench/engine/ledger.ts#postLedgerEntry` |
| Gap | Pod-shatter immediate loss has generic factor only, no bean-specific timer | MISSING — `dry_bean` pod-shatter state transition; generic `src/farmbench/engine/timing-curves.ts#shatterLossFactor` only |

Verdict: Partially functional
Evidence class: source-verified
