# Stage 4 — Population assessment

**Design intent.** `lat.md/crops.md#Planting timing and weather losses` publishes population-based replant triggers (`REPLANT_TRIGGERS`, `timing-curves.ts:396-407`) and the prompt asks whether the trigger is surfaced and reachable through tools before the stand is lost.

**Exposed / reachable / functional**

- `replantTriggered` is **live**: `cropWeatherStress` calls it with emerged plants and `janDayOfYearFromRunDay(stand.plantingDay)` (`src/farmbench/engine/crop-zones.ts:1306-1315`, `timing-curves.ts:410-427`), producing `replantRecommended` telemetry (`agronomy.ts:1169`).
- Perception is strong: `get_field_status` returns `emergedPlantsPerAcre`, `crustLossPct`, `replantRecommended` (`observability.ts:293-297`); `get_replant_advice` (`observability.ts:1258-1320`) returns emerged vs `targetPlantsPerAcre`, `crustLossPct`, `replantFeasible`, and `enablingTool: 'plant'`; `environmentalReadinessAlerts` emits a high-severity `crop:replant` alert naming `get_replant_advice` (`src/farmbench/engine/observe-alerts.ts:810-826`).
- `buildObservation` fields carry the stand telemetry (`observe.ts:167-169`, `observe-views.ts:1271-1276`), so no hidden state is needed.

**Broken / missing for an AI agent**

- **The trigger is unreachable from crusting alone at a normal seeding rate.** Corn target 32,000 × (1 − 0.35) = 20,800 > 18,000 threshold; soybean 135,000 × 0.65 = 87,750 > 65,000. Since `crustingEmergenceLossFraction` caps at 35% (`timing-curves.ts:382-388`) and `cropWeatherStress` applies it once (`crop-zones.ts:1286-1289`), `replantRecommended` stays false unless the agent deliberately under-seeds (`populationFactor` < ~0.56 corn / ~0.48 soybean) or a different kill cause failed the stand.
- `get_replant_advice` computes its own `crustLoss` from a different accumulator (`observability.ts:1288-1292`), so even the advisory can drift from settlement.

**Fix.** Either lower the trigger thresholds / allow cumulative crust loss across events so a 35% emergence cut on a full stand can cross them, or publish a graded "thin stand" recovery factor that pays partial replant without requiring the hard population gate.
