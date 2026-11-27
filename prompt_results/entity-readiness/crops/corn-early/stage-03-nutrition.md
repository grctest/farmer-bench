# Stage 3: Nutrition: good and bad — corn early hybrid

**Stage verdict: Fully functional.** The reference N, uptake curve and harvest debit are live; the legume/continuous-corn adjustments follow recorded history.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | get_crop_guide / get_field_status / perform_work_order — tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701; src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | phase/domain-scoped tool entries; schema admits crop_id/field_id and order args |
| Registration + availability | src/farmbench/tools/registry.ts:49,135 / availableToolsForState | source-verified | single entry per tool; domain/phase gating only |
| Handler / mutation | engine/crop-completion.ts / engine/crop-nutrients.ts#applyCropNutrientUptake / engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | see trace |
| N reference + uptake | catalog/data/crops/corn_early.json nitrogen_reference_lb_ac=150; engine/crop-nutrients.ts#applyCropNutrientUptake / engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | 150 lb/ac, no credit; uptake routed through the shared corn curve (`nutrient-demand.ts:47,160,303`); 195 bu/ac ceiling does not lower the recommendation. |
| Denitrification / balance | engine/fertilizer.ts / engine/nutrient-demand.ts | source-verified | fall-N wet-ground losses and nutrient mass balance are live |

## Complete end-to-end trace

- `fertilizerNutrientApplication` moves N/P/K; `settleCropNutrientsAtHarvest` debits removal.
- Nitrogen stress falls with low sufficiency; excessive or poorly timed N is not credited as free yield.
- tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).
- Settlement: `engine/market-sale-paths.ts#settledLotPriceCents / engine/elevator.ts#buildSettlementTicket / tools/registry.ts#exportToolSchemas`; ledger `src/farmbench/engine/ledger.ts:140-199`; NAV `src/farmbench/engine/scoring.ts:968-1009`.

## Findings at this stage

No stage-specific defect found; every applicable gate is source-verified as passing.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
