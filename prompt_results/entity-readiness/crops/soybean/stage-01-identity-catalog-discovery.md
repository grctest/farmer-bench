# Stage 1: Identity, catalog and discovery — soybean

**Stage verdict: Fully functional.** `soybean` is a distinct row with pollination_dependent(light), storage_sensitive and a food-grade programme.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | get_crop_guide / get_field_status / perform_work_order — tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701; src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | phase/domain-scoped tool entries; schema admits crop_id/field_id and order args |
| Registration + availability | src/farmbench/tools/registry.ts:49,135 / availableToolsForState | source-verified | single entry per tool; domain/phase gating only |
| Handler / mutation | engine/crop-completion.ts / engine/crop-nutrients.ts#applyCropNutrientUptake / engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | see trace |
| Catalog row | catalog/data/crops/soybean.json | source-verified | id/name = soybean / Soybeans; GDD 10/30/1200; ceiling 70 bu/ac; price 1150¢ |
| Load / lookup | catalog/crops.ts#loadCropCatalog :15-43 / #findCropDefinition :220-225; catalog/schemas.ts#CROP_IDS | source-verified | loadCropCatalog + findCropDefinition resolve one row, no duplicate id |
| Variety / SKU | engine/varieties.ts#VARIETIES :29-120 / #varietiesForCrop; engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS :638-731 | source-verified | `soybean-2.0mg`/`2.8mg` distinct; `high_oleic_soybean` (+75¢/bu) and `ip_soybean` (+50¢/bu) approved SKUs with identity gates. |

## Complete end-to-end trace

- `get_crop_guide` publishes the window, stages and forecast from the catalog; `get_field_status` reads the same row.
- No alias collapses soybean into another crop; 140,000 seeds/ac and 60 lb/bu oilseed profile resolve from catalog rows.
- tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).
- Settlement: `engine/market-sale-paths.ts#settledLotPriceCents / engine/elevator.ts#buildSettlementTicket / tools/registry.ts#exportToolSchemas`; ledger `src/farmbench/engine/ledger.ts:140-199`; NAV `src/farmbench/engine/scoring.ts:968-1009`.

## Findings at this stage

No stage-specific defect found; every applicable gate is source-verified as passing.

Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
