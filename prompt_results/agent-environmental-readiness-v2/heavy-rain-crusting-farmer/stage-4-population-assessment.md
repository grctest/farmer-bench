# Stage 4 — Population assessment

The agent compares emerged plants against the crop target and reaches a population-based replant trigger through tools.

## What works
`REPLANT_TRIGGERS` and `replantTriggered` (`src/farmbench/engine/timing-curves.ts:493-585`) publish per-crop thin-stand thresholds and deadlines (corn 18,000 vs 32,000 before day 145, soybean 65,000 vs 135,000 before day 161, plus oats, barley, canola, potato, sugar beet and pumpkin). `cropWeatherStress` recomputes emerged population after crust loss and calls `replantTriggered` with `janDayOfYearFromRunDay(plantingDay)` (`crop-zones.ts:1460-1477`). The `get_replant_advice` tool is registered (`tools/registry/observability.ts:2448-2515`), and `observe-alerts.ts:997-1003` advertises it as the enabling tool. A runtime probe confirmed the trigger flips on run-day 100 and off on day 150 for a 17,000-plant corn stand.

## What is broken or missing for an agent
The tool reads `stand.emergedPlantsPerAcre` and `stand.replantRecommended` first; both are persisted at night. Its fallback trigger uses the stale accumulator, so a same-morning crust loss is not reflected until the next settlement.

## Fix
Compute the advisory from the shared `crustRain48hMm` derivation so the tool and settlement agree within a phase.

## Evidence
[S] source-verified, [R] runtime-probed; `lat.md/crops.md#Planting timing and weather losses` is the design authority.

## Renewal (current source)

Stage is fully functional: `replantTriggered` (`timing-curves.ts#REPLANT_TRIGGERS`) and `get_replant_advice` (`tools/registry/observability.ts:2546-2599`) are live, and the tool now takes `crustLoss` from `stand.crustRain48hMm` and the trigger from `janDayOfYearFromRunDay(plantingDay)` (`:2581-2587`), so the previously stale input is gone.
