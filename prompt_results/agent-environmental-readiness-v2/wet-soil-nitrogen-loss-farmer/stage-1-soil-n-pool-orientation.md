# Stage 1 — Soil N pool orientation

**Design intent.** `lat.md/crops.md#Soil`, `lat.md/precision-agronomy.md#Soil testing` and `lat.md/tool-domains.md#Schema fallbacks` require the agent to see mineral N and saturation before it commits an application.

**Exposed / reachable / functional**

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:184`) publishes `soil.nitrogenKgHa`, `soil.nitrateNitrogenKgHa` (via `soil` block), `waterFilledPoreSpace`, `soilWaterMm`, `seasonPrecipMm` and `tillageSystem` (`observability.ts:253-289`). `buildObservation` adds `soilNitrateKgHa`, WFPS and pond depth per field (`src/farmbench/engine/observe-views.ts:1161-1182`).
- `get_nitrogen_balance` (`observability.ts:1220-1253`) returns soil nitrate, `waterFilledPoreSpace`, today's `denitrificationKgHaToday`, `anaerobicGateOpen: wfps > 0.6` and `seasonPrecipMm`, with `enablingTool: 'get_nutrient_status'`. Generated schema exposes `fieldId`/`field_id`.
- `get_nutrient_status` (`observability.ts:1171`) and `environmentalReadinessAlerts` (`src/farmbench/engine/observe-alerts.ts:744-788`) surface WFPS>0.6 and pool concerns before loss settles.
- Baselines are calibrated per texture (`src/farmbench/engine/soil.ts#SOIL_NITROGEN_BASELINES` :101-144); the opening is loam (`scenario.ts:45`).

**Broken / missing for an AI agent**

- `get_nitrogen_balance` recomputes denitrification from **post-drain** `waterFilledPoreSpace(field.soil)` (`observability.ts:1233-1239`), while the live loss uses **pre-drain** WFPS including infiltrated rain (`soil.ts#preDrainWaterFilledPoreSpace` :370-379, called at `:491-522`). The published "today's loss" can read zero while the tick actually denitrifies.
- No read tool exposes the season-to-date mineralization/denitrification/leaching totals, so the agent cannot reconcile the budget from tools alone.

**Fix.** Publish `nitrogenProcessFlux` (and a season ledger) on the field and have `get_nitrogen_balance` read that instead of recomputing from post-drain state.
