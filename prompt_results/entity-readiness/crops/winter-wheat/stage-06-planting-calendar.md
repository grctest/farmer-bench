# Stage 6: Planting calendar: right, too early, too late — winter wheat

**Stage verdict: Fully functional.** The published window, optimum, soil-temperature gate, final-planting deadline and 0.7 void factor are all live at settlement.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | get_crop_guide / get_field_status / perform_work_order — tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701; src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | phase/domain-scoped tool entries; schema admits crop_id/field_id and order args |
| Registration + availability | src/farmbench/tools/registry.ts:49,135 / availableToolsForState | source-verified | single entry per tool; domain/phase gating only |
| Handler / mutation | engine/crop-completion.ts / engine/crop-nutrients.ts#applyCropNutrientUptake / engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | see trace |
| Window / deadline | catalog/data/crops/winter_wheat.json planting window Aug 25-Oct 5 (opt Sep 1-20); engine/timing-curves.ts#PLANTING_SLOPES :36-158 / #FINAL_PLANTING_DAYS :906-940 / #FINAL_PLANTING_VOID_FACTOR :982 / #MULCH_BONUS_CROPS :1066-1075 | source-verified | final planting 290; void factor 0.7 |
| Slopes / soil gate | engine/timing-curves.ts#PLANTING_SLOPES :36-158 / #FINAL_PLANTING_DAYS :906-940 / #FINAL_PLANTING_VOID_FACTOR :982 / #MULCH_BONUS_CROPS :1066-1075 PLANTING_SLOPES | source-verified | autumn optimum day 253; 0.002/day early, 0.005/day late; 4 °C soil gate; day-290 final planting (non-RMA). |

## Complete end-to-end trace

- `plantingDateYieldFactor`, `soilTemperatureGate` and `finalPlantingCoverage` are all live.
- Replant rebinds seed, labour and machine through the work-order activation path.
- tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).
- Settlement: `engine/market-sale-paths.ts#settledLotPriceCents / engine/elevator.ts#buildSettlementTicket / tools/registry.ts#exportToolSchemas`; ledger `src/farmbench/engine/ledger.ts:140-199`; NAV `src/farmbench/engine/scoring.ts:968-1009`.

## Findings at this stage

No stage-specific defect found; every applicable gate is source-verified as passing.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
