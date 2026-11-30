# Stage 3 — No-spray / no-fert tending (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Withholding spray/fertilizer reaches generic quality state, but flower bloom heat stress has no calibrated rule.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| spray/fert work orders are skippable | `tools/registry-work-orders.ts#createSprayWorkOrder`, `createFertilizerWorkOrder` (no mandatory call) | source-verified | supported |
| scouting / alerts actionable | `scout_field`, `domainObservationAlerts` (`engine/observe-alerts.ts`) | source-verified | supported |
| withheld inputs degrade quality | `engine/agronomy.ts#fieldPestQuality`, `engine/phenology.ts#dailyQualityProduct` (generic weights) | source-verified | partial |
| flower heat stress calibrated | `engine/crop-zones.ts#floweringHeatGroup`, `engine/timing-curves.ts#FLOWERING_HEAT_RULES` | source-verified | **AUD-02 (open)** |

**Trace:** `createAgronomySystem` → per-tick quality accumulator → `dailyQualityProduct` → `flowerHarvestGrade` at cut. `floweringHeatGroup` returns `undefined` for `cut_flowers`/`sunflower_flowers`, so no flower heat-loss curve applies; withheld-input and weather stress reach grade only through generic quality weights. Observation still reports stand state and enabling tools.

**Verdict: partial — AUD-02 (Medium).** Fix and regression scenarios in `findings-and-fixes.md`. Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: AUD-02 open — generic heat weighting only. Current symbols: `applyFlowerHarvestCompletion`, `NO_COOLER_TEMPERATURE_C`, `advanceFlowerQuality`, `flower_cull`, `buyerStandingBlock`. Historical stage analysis above is retained.
