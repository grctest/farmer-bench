# Stage 6 — Settlement

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Irrigation completion into soil water, ET/Ky yield, waterlogging/drainage, nutrient uptake, pumping-energy ledger, right/well NAV and graded lot; sale-outlet parity and no double count of saved water via VRI and stage weighting.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `N/A — settlement is cross-stage` | no dedicated registry entry | source-verified |
| Provider schema / fallback / aliases | `N/A` | no dedicated schema | source-verified |
| Dispatcher validation | `N/A` | no dedicated validation | source-verified |
| Handler | `harvest_field / settle_elevator / sell_spot handlers` | graded lot sale posts once | source-verified |
| Engine mutation | `src/farmbench/engine/yield.ts#etDeficitYieldFactor / #WATER_STRESS_KY; src/farmbench/engine/agronomy.ts#createAgronomySystem` | ET deficit and stage Ky factors applied to yield | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/market-system.ts#createMarketSystem` | Night sale and wet-holding passes run in fixed order | source-verified |
| Persisted state / invariants | `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState` | water-date/sensing/marketing invariants checked | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | water and lot observations surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/scoring.ts#computeNav` | water-right/well capital and cash in NAV | source-verified |

## Positive path

A watered field's soil water feeds waterStress and etDeficitYieldFactor, so stress loss is avoided in the graded lot; per-zone VRI settlement and energy postings consume persisted water/energy truth.

## Negative / guard path

Night limit-order sale parity is shared with the elevator scenario and bypasses identity/lien gates, but no water-specific double-count was confirmed in source; no runtime proof of the full settlement chain.

## Exact citations

- `src/farmbench/engine/yield.ts#etDeficitYieldFactor`
- `src/farmbench/engine/yield.ts#WATER_STRESS_KY`
- `src/farmbench/engine/soil.ts#waterStress`
- `src/farmbench/engine/state/invariants-sensing-marketing-water.ts#assertSensingMarketingWaterState`
- `src/farmbench/engine/scoring.ts#computeNav`

## Stage findings

No stage-specific defect confirmed in the current tree; see `findings-and-fixes.md` for cross-stage items.
