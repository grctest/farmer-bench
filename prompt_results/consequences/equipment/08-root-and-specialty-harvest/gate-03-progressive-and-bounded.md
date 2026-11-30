# Gate 03 — Progressive and bounded

Holding, frost, cure, blight, flower decay, rot, wear, and debt worsen under explicit clamps and integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated exposure accrues via Night without caller re-entry | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Registration/availability predicate | Holding-window status and cooler gates bound intake and decay | `src/farmbench/engine/crop-quality.ts#rootHoldingWindowStatus`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolerCapacityGate` |
| Handler | Completion handler rounds units and cents to integers | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` |
| Engine mutation | Frost loss capped, cure bounded, blight quality floored, flower decay clamped | `src/farmbench/engine/crop-quality.ts#rootFrostExposureLossPct`, `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `src/farmbench/engine/crop-quality.ts#potatoBlightQuality`, `src/farmbench/engine/flower-quality.ts#advanceFlowerQuality` |
| Scheduler/Night caller | Night applies clamp loss, holding loss, and produce decay once per pass | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, `src/farmbench/engine/crop-quality.ts#produceHoldingLoss` |
| Persisted state | Sugar/tare bands, specialty bands, and clamp multipliers bound grade | `src/farmbench/engine/crop-quality.ts#SUGAR_BEET_QUALITY_BANDS`, `src/farmbench/engine/crop-quality.ts#specialtyCropBand`, `src/farmbench/engine/crop-quality.ts#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` |
| Observation/alert | Holding and frost alerts re-derive from worsening persisted state | `src/farmbench/engine/crop-quality.ts#rootHoldingAlerts` |
| Recovery action | Cure days, cooling temp/RH, and repair downtime bounded | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `src/farmbench/engine/flower-quality.ts#NO_COOLER_RH_PCT`, `src/farmbench/engine/machinery.ts#repairDowntimeDays` |
| Buyer/disposal gate | Beet grade bands and flower lot grades cap value deterministically | `src/farmbench/engine/crop-quality.ts#sugarBeetGradeForMeasuredQuality`, `src/farmbench/engine/flower-quality.ts#flowerLotGrade` |
| Ledger/NAV settlement | Wear, fuel-reserve stall, and repair quotes use bounded integer math | `src/farmbench/engine/machinery.ts#applyMachineWear`, `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve`, `src/farmbench/engine/machinery.ts#repairQuoteCents` |

Verdict: Fully functional

Evidence class: source-verified
