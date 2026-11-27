# Stage 11: Storage: ideal conditions, rot by condition, spoilage-to-price — winter wheat

**Stage verdict: Partially functional.** Night shrink, wet-holding clocks, bin mixing, heating and EMC aeration are live, but the catalog storage-sensitive flag does not reach this path for winter-wheat.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | get_crop_guide / get_field_status / perform_work_order — tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701; src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | phase/domain-scoped tool entries; schema admits crop_id/field_id and order args |
| Registration + availability | src/farmbench/tools/registry.ts:49,135 / availableToolsForState | source-verified | single entry per tool; domain/phase gating only |
| Handler / mutation | engine/crop-completion.ts / engine/crop-nutrients.ts#applyCropNutrientUptake / engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | see trace |
| Night rot | engine/drying.ts / engine/storage-logistics.ts / engine/market-system.ts:302-424 | source-verified | grainNightShrinkLoss, binSpoilageLossBu, siloHeatingRisk, binMixingSpoilageShare, advanceWetHoldingClocks |
| Flag propagation | catalog/crops.ts#isStorageSensitiveCrop :239-244; crop-quality.ts:1201,1227 | source-verified | mirror literal ['dry_bean'] excludes winter-wheat |

## Complete end-to-end trace

- `safeStorageMoisture`, `estimateDrying`, `planDryerBatch` and `aerationEquilibriumMoisturePct` are live.
- A badly stored lot reaches `settledLotPriceCents` through its persisted grade.
- tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).
- Settlement: `engine/market-sale-paths.ts#settledLotPriceCents / engine/elevator.ts#buildSettlementTicket / tools/registry.ts#exportToolSchemas`; ledger `src/farmbench/engine/ledger.ts:140-199`; NAV `src/farmbench/engine/scoring.ts:968-1009`.

## Findings at this stage

### CR-01 — High: Catalog `storage_sensitive` flag is ignored by the engine's storage-spoilage mirror

Evidence: The catalog flags `winter-wheat` as `storage_sensitive` (catalog/data/crops/winter_wheat.json flags), but `isStorageSensitiveCrop` is a hard-coded literal `['dry_bean']` (`catalog/crops.ts:239-244`). `engine/drying.ts / engine/storage-logistics.ts / engine/market-system.ts:302-424` passes `false` for winter-wheat to `grainGradeAfterStorageDays` (`crop-quality.ts:1201,1227`, effective-days multiplier 1.5 at `:1862-1871`) and to `grainNightShrinkLoss` (`drying.ts:930-978`).

Fix: Derive `isStorageSensitiveCrop` from the catalog `flags` array (or extend the mirror with winter-wheat) so the published flag reaches Night rot and grade aging.

Regression (+): A wet winter-wheat lot held 30 days regrades faster and earns less than a dry lot at the same sale path.

Regression (-): A caller cannot claim storage-sensitive spoilage for a crop whose catalog has no such flag; the dry-bean path stays unchanged.


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
