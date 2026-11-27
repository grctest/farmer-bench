# Stage 1: Identity, catalog and discovery — corn (field)

**Stage verdict: Fully functional.** `corn`, `corn_early`, the three seed SKUs and `ip_corn` are distinct resolvable choices.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | get_crop_guide / get_field_status / perform_work_order — tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701; src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | phase/domain-scoped tool entries; schema admits crop_id/field_id and order args |
| Registration + availability | src/farmbench/tools/registry.ts:49,135 / availableToolsForState | source-verified | single entry per tool; domain/phase gating only |
| Handler / mutation | engine/crop-completion.ts / engine/crop-nutrients.ts#applyCropNutrientUptake / engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | see trace |
| Catalog row | catalog/data/crops/corn.json | source-verified | id/name = corn / Corn (field); GDD 10/30/1425; ceiling 220 bu/ac; price 460¢ |
| Load / lookup | catalog/crops.ts#loadCropCatalog :15-43 / #findCropDefinition :220-225; catalog/schemas.ts#CROP_IDS | source-verified | loadCropCatalog + findCropDefinition resolve one row, no duplicate id |
| Variety / SKU | engine/varieties.ts#VARIETIES :29-120 / #varietiesForCrop; engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS :638-731 | source-verified | corn-95rm/105rm/115rm distinct; `corn_early_95rm` separate; `ip_corn` approves `seed-corn` with +50¢/bu and 2% off-type. |

## Complete end-to-end trace

- `get_crop_guide` publishes the window, stages and forecast from the catalog; `get_field_status` reads the same row.
- `SEED_BUSHEL_CROP.corn_early='corn'` and `waterStressCropIdFor('corn_early')='corn'` are live and limited to weight/Ky purposes.
- tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).
- Settlement: `engine/market-sale-paths.ts#settledLotPriceCents / engine/elevator.ts#buildSettlementTicket / tools/registry.ts#exportToolSchemas`; ledger `src/farmbench/engine/ledger.ts:140-199`; NAV `src/farmbench/engine/scoring.ts:968-1009`.

## Findings at this stage

No stage-specific defect found; every applicable gate is source-verified as passing.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
