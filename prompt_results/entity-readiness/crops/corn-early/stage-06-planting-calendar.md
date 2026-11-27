# Stage 6: Planting calendar: right, too early, too late — corn early hybrid

**Stage verdict: Fully functional.** The published window, optimum, soil-temperature gate, final-planting deadline and 0.7 void factor are all live at settlement.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | get_crop_guide / get_field_status / perform_work_order — tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701; src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | phase/domain-scoped tool entries; schema admits crop_id/field_id and order args |
| Registration + availability | src/farmbench/tools/registry.ts:49,135 / availableToolsForState | source-verified | single entry per tool; domain/phase gating only |
| Handler / mutation | engine/crop-completion.ts / engine/crop-nutrients.ts#applyCropNutrientUptake / engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | see trace |
| Window / deadline | catalog/data/crops/corn_early.json planting window Apr 10-May 25 (opt Apr 15-May 5); engine/timing-curves.ts#PLANTING_SLOPES :36-158 / #FINAL_PLANTING_DAYS :906-940 / #FINAL_PLANTING_VOID_FACTOR :982 / #MULCH_BONUS_CROPS :1066-1075 | source-verified | final planting 155; void factor 0.7 |
| Slopes / soil gate | engine/timing-curves.ts#PLANTING_SLOPES :36-158 / #FINAL_PLANTING_DAYS :906-940 / #FINAL_PLANTING_VOID_FACTOR :982 / #MULCH_BONUS_CROPS :1066-1075 PLANTING_SLOPES | source-verified | Alias to corn gives optimum day 121 and 0.009 late loss (`timing-curves.ts:37-42,184`) rather than the catalog's earlier optimum. |

## Complete end-to-end trace

- `plantingDateYieldFactor`, `soilTemperatureGate` and `finalPlantingCoverage` are all live.
- Replant rebinds seed, labour and machine through the work-order activation path.
- tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).
- Settlement: `engine/market-sale-paths.ts#settledLotPriceCents / engine/elevator.ts#buildSettlementTicket / tools/registry.ts#exportToolSchemas`; ledger `src/farmbench/engine/ledger.ts:140-199`; NAV `src/farmbench/engine/scoring.ts:968-1009`.

## Findings at this stage

### CR-04 — Medium: Early hybrid inherits full-season corn planting slopes instead of its own earlier optimum

Evidence: `PLANTING_SLOPES` has no `corn_early` key; the alias map at `timing-curves.ts:184` sends `corn_early` to `corn` (optimalDay 121, 0.004/0.009 per day, `timing-curves.ts:37-42`). The catalog optimum is Apr 15-May 5, an earlier midpoint than day 121.

Fix: Add a distinct `corn_early` row to `PLANTING_SLOPES` at the catalog optimum midpoint with a steeper late penalty; keep the alias only for genuinely shared curves.

Regression (+): Planting at the catalog optimum yields the highest factor for the hybrid, not for full-season corn.

Regression (-): Planting 10 days late is penalised more than 10 days early for `corn_early`.


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
