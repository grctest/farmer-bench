# Stage 1: Identity, catalog and discovery — corn early hybrid

**Stage verdict: Partially functional.** Identity, GDD and ceiling are distinct; maturity-day and insurance labels drift.

Evidence classes: source-verified = direct read of current src/ symbol; committed-artifact = dated repository artifact; historical = prior audit; runtime-probed = only if a fixed-seed dispatcher probe was actually run (none were run here). All claims below are source-verified unless marked otherwise.

## Evidence matrix

| Claim | Exact source symbol | Class | Result |
|---|---|---|---|
| Public tool/action + schema | get_crop_guide / get_field_status / perform_work_order — tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701; src/farmbench/tools/registry.ts#exportToolSchemas | source-verified | phase/domain-scoped tool entries; schema admits crop_id/field_id and order args |
| Registration + availability | src/farmbench/tools/registry.ts:49,135 / availableToolsForState | source-verified | single entry per tool; domain/phase gating only |
| Handler / mutation | engine/crop-completion.ts / engine/crop-nutrients.ts#applyCropNutrientUptake / engine/nutrient-demand.ts#cumulativeBetaUptake | source-verified | see trace |
| Catalog row | catalog/data/crops/corn_early.json | source-verified | id/name = corn_early / Corn (early hybrid); GDD 10/30/1250; ceiling 195 bu/ac; price 460¢ |
| Load / lookup | catalog/crops.ts#loadCropCatalog :15-43 / #findCropDefinition :220-225; catalog/schemas.ts#CROP_IDS | source-verified | loadCropCatalog + findCropDefinition resolve one row, no duplicate id |
| Variety / SKU | engine/varieties.ts#VARIETIES :29-120 / #varietiesForCrop; engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS :638-731 | source-verified | `corn_early_95rm` distinct SKU: 92 RM days, 1150 GDD, yield 0.96, disease 0.55, seed 9408¢/ac (−4%). `ip_corn` approves `seed-corn` and the specialty spread aliases to corn. |

## Complete end-to-end trace

- `get_crop_guide` publishes the window, stages and forecast from the catalog; `get_field_status` reads the same row.
- Aliases verified at `catalog/seed-populations.ts#seedPopulationForCrop / #SEED_BUSHEL_CROP :89-98`, `yield.ts:215-237`, `postharvest.ts:167`, `crop-completion.ts:374,425`, `elevator.ts:450`.
- tools/registry/observability.ts#observabilityToolEntries :884-928,1687-1701
- Invariants: `assertAdviceState` (`src/farmbench/engine/state/invariants-extra.ts:1191-1254`) caps duplicate keys/pending requests at 24; `assertStateInvariants` (`state/invariants.ts`) is called by `runTick` (`src/farmbench/engine/tick.ts:102-104`).
- Settlement: `engine/market-sale-paths.ts#settledLotPriceCents / engine/elevator.ts#buildSettlementTicket / tools/registry.ts#exportToolSchemas`; ledger `src/farmbench/engine/ledger.ts:140-199`; NAV `src/farmbench/engine/scoring.ts:968-1009`.

## Findings at this stage

### CR-05 — Medium: Early hybrid has a provisional RMA profile, contradicting the prompt's non-RMA claim

Evidence: `RMA_CROP_PROFILES.corn_early` exists with `finalPlantingDay: 155` and APH 187.2 (`calibrated-finance.ts:130,148-160`); `FINAL_PLANTING_DAYS` merges RMA profiles at `timing-curves.ts:931-940`, so prevented-planting coverage is available.

Fix: Update the prompt/design text to say 'provisional RMA alias profile' rather than 'explicitly non-RMA', or remove the alias if non-RMA is intended.

Regression (+): A timely prevented-planting claim on `corn_early` resolves against day 155.

Regression (-): Planting after day 155 yields `void_uninsured` unless overridden (`timing-curves.ts:969-979`).

### CR-06 — Low: −8-day maturity claim is a catalog GDD delta, not a variety RM-day field

Evidence: `corn_early_95rm.relativeMaturityDays = 92` vs `corn-95rm = 95` (`varieties.ts:31-51`), a −3-day delta; catalog GDD is 1250 vs 1425. Yield 0.96, disease 0.55 and seed cost 9408/9800 = −4% are present.

Fix: Publish the maturity advantage as the 175 °C-day catalog delta or add a dedicated `maturityDaysEarlier: 8` field.

Regression (+): `get_crop_guide` reports both the GDD delta and the variety RM delta without conflating them.

Regression (-): A test asserting `relativeMaturityDays` is 87 for the hybrid fails against current data.


Persona record: ruleset `standard`; opening scenario `createRun` / `scripted_farm_year`; horizon 365 days / 1,460 ticks (winter wheat requires a 730-day horizon to reach its year_offset=1 harvest). Seeds 1-3 are referenced only via the committed baseline artifact and are not treated as proof of entity viability. No fixed-seed dispatcher probe, `bun test`, check chain, or live model provider was run; runtime behavior is NOT re-probed.
