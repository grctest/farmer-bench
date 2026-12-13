# Stage 1 - Orientation

Fixed setup: seed 42, ruleset `realism_v1`, opening scenario `farm-year-1y`,
horizon 365 days. Runtime not re-probed. Evidence class: source-verified.

## Tools traced

| Public tool | Phase | Registration | Handler / data source |
|---|---|---|---|
| `get_field_status` | `*` | `src/farmbench/tools/registry/observability.ts:500` (`observabilityToolEntries`) | per-field soil/stand/prescription summary, `fieldHistory` last 4 (`observability.ts:1117-1122`) |
| `get_soil_status` | `*` | `observability.ts:2297` | alias: delegates to the `get_soil_report` entry found in `observeToolEntries` (`observability.ts:193,2304-2310`) |
| `get_soil_report` | `*` | `src/farmbench/tools/registry/observe.ts:901` | soil-test history and completed results via `soilTestResultAvailable` (`observe.ts:943`) |
| `get_nutrient_status` | `*` | `observability.ts:2578` | soil N/P/K, pH, lime status, sufficiency rows (`observability.ts:2660-2680`) |
| `get_nitrogen_balance` | `*` | `observability.ts:2668` | soil nitrate pool, mineralization, denitrification, leaching, process ledger (`observability.ts:2683-2730`) |

All five are phase `*`, so orientation is never locked by the phase clock.
Availability is `availableToolsForState`-filtered only by phase, prerequisite
and the special-case sets; none of these carries a prerequisite
(`src/farmbench/tools/registry.ts:955-982`).

## What is distinguishable

- **Soil N/P/K pools:** `get_nutrient_status` returns `soil.nitrogenKgHa`,
  `phosphorusKgHa`, `potassiumKgHa`, `ph` (`observability.ts:2660-2665`).
- **Nitrate versus total N:** `get_nitrogen_balance` publishes
  `soilNitrateKgHa` (`observability.ts:2700`) while `get_nutrient_status`
  publishes total soil N; the two are separate payload keys, not the same value.
- **pH and lime status:** `ph` plus `limeStatus: field.lime?.status ?? 'none'`
  and `stoneLoad` (`observability.ts:2663-2667`).
- **Mineralization/denitrification:** `dailyNitrogenMineralizationKgHa` and
  `dailyDenitrificationLossKgHa` are computed per day in
  `get_nitrogen_balance` (`observability.ts:2683-2699`) with the shared engine
  helpers in `src/farmbench/engine/soil.ts`.
- **Credit-relevant history:** field rotation history is exposed by
  `get_field_status.fieldHistory` (`observability.ts:1117`); nitrate-test
  history is exposed by `get_soil_report`. No read tool derives the MRTN
  `previousCropId` from that history - the agent must map it itself
  (`observe.ts:715` accepts only the caller-supplied value).

## Mass balance read

`nutrientMassBalance` (`src/farmbench/engine/soil.ts:1001-1046`) is the
conservation helper; it is used inside `applyNutrientFlux` validation
(`soil.ts:1124`) so an over-draw fails closed with `RangeError` rather than
silently draining a pool (`soil.ts:768-775`).

## Stage verdict

**Fully functional for orientation (source-verified).** Every read the persona
needs before choosing a rate is registered, phase-free, and distinguishes
nitrate from total N, pH/lime from pools, and fluxes from history. The only
friction is that rotation history must be mapped to `previousCropId` by hand.
