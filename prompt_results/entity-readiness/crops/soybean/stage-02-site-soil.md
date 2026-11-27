# Stage 2: Site and soil: best and worst ground — soybean

**Stage verdict: Fully functional.** Soil quality, pH, trafficability, compaction, stone and rotation state are read by the decision path and published before commitment.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | get_crop_guide / get_field_status / perform_work_order — tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701; src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | phase/domain-scoped tool entries; schema admits crop_id/field_id and order args |
| Registration + availability | src/farmbench/tools/registry.ts:49,135 / availableToolsForState | source-verified | single entry per tool; domain/phase gating only |
| Handler / mutation | engine/crop-completion.ts / engine/crop-nutrients.ts#applyCropNutrientUptake / engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | see trace |
| Soil / trafficability | engine/soil.ts#soilQualityMultiplier / #phQualityFactor / #isTrafficable / engine/yield.ts#WATER_STRESS_KY :190-210 / #waterStressCropIdFor :215-237 / #continuousCornYieldFactor :326-340 | source-verified | soil class, pH, trafficability, compaction and stone penalties reach yield math |
| Rotation memory | crop-quality.ts:595-616; engine/yield.ts#WATER_STRESS_KY :190-210 / #waterStressCropIdFor :215-237 / #continuousCornYieldFactor :326-340 | source-verified | preceding soybean returns +2% quality (`crop-quality.ts:606-611`) and a 40 lb/ac N credit (`nutrient-recommendations.ts:174,485`); consecutive soybeans raise `rotationPathogenPressure`. |

## Complete end-to-end trace

- `phQualityFactor`, `isTrafficable` and `soilTrafficabilityReason` are consumed by work-order guards.
- Per-field rain/hail variation and frost-pocket elevation reach the stand climate path.
- tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).
- Settlement: `engine/market-sale-paths.ts#settledLotPriceCents / engine/elevator.ts#buildSettlementTicket / tools/registry.ts#exportToolSchemas`; ledger `src/farmbench/engine/ledger.ts:140-199`; NAV `src/farmbench/engine/scoring.ts:968-1009`.

## Findings at this stage

No stage-specific defect found; every applicable gate is source-verified as passing.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
