# Stage 1 — Orientation

**Design intent.** `lat.md/crops.md#Soil`, `lat.md/land-water.md#Drainage` and `lat.md/tool-domains.md#Schema fallbacks` require the agent to see each field's cover, slope/drainage and erosion/runoff exposure.

**Exposed / reachable / functional**

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:184`) returns `soilClass`, `tillageSystem`, `residueKgHa`, `compaction`, `erosionLossKgHa`, `soilLostKgHa`, `drainage` (incl. `waterwayConditionPct`, `effectiveDrainageMmPerDay`) and soil P/K (`observability.ts:253-320`). `buildObservation` adds `waterFilledPoreSpace`, `soilLostKgHa`, `runoffPKgHa`, `runoffKKgHa`, `tileInstalled` (`src/farmbench/engine/observe-views.ts:1139-1209`).
- `get_erosion_status`, `get_drainage_risk`, `get_nutrient_status` (`observability.ts:1128`, `:1057`, `:1171`) are registered read-only tools; generated schema entries expose `fieldId`/`field_id` (`input-schema-fallbacks.json`).
- Slope is derived from soil class in the live tick (`agronomy-field-weather.ts:79-83`: A=1%, B=3%, C=6%), so the exposure is real even though `soilClass` is the agent-visible proxy.

**Broken / missing for an AI agent**

- The agent cannot see the numeric slope that settlement uses; `soilClass` is published but the 1/3/6% mapping is only in engine code.
- Read-side runoff/sediment use `slopePct: 0` (`observability.ts:1142`, `:1162`, `:1189-1195`), so the published `runoffPKgHa/runoffKKgHa` and `get_drainage_risk.sedimentLossKgHa` **under-report** the real debit for sloping fields.

**Fix.** Publish `slopePct` in `get_field_status` and pass the soil-class slope into every read-side runoff/sediment helper so perception matches settlement.
