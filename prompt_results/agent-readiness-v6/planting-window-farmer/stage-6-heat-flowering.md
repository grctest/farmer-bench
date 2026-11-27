# Stage 6 — Heat at flowering

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Predicted and actual flowering through GDD/vernalization/photoperiod into stage-specific heat loss and final grade/yield; verify the effect is not cosmetic and that persisted quality reaches every applicable sale outlet.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — flowering heat is a crop effect, not a standalone tool` | no dedicated registry entry | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `plant_field / harvest_field handlers` | stand and lot created through work orders | source-verified |
| Engine mutation | `src/farmbench/engine/phenology.ts#gddForDay / #stageForGdd / #vernalizationProgress / #photoperiodFactor / #dailyQualityProduct` | development and daily quality product | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/agronomy.ts#createAgronomySystem` | Night advances GDD/stage and accumulates quality | source-verified |
| Persisted state / invariants | `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` | floweringHeatYieldFactor applied to lot quantity/value | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | predicted flowering date observable | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | graded persisted value consumed at sale | source-verified |

## Positive path

floweringHeatYieldFactor has a live caller in applyCropWorkOrderCompletion, so heat at flowering reduces harvest yield/value rather than only emitting advice.

## Negative / guard path

No runtime proof of the magnitude or sale parity; source shows the grade/value reaches settledLotPriceCents on the sale path.

## Exact citations

- `src/farmbench/engine/phenology.ts#dailyQualityProduct`
- `src/farmbench/engine/agronomy.ts#quarterlyCropGdd`
- `src/farmbench/engine/timing-curves.ts#floweringHeatYieldFactor`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
