# Verification - sunflower

## Method

Source-first audit of the current `/workspace/farmer-bench` tree. No runtime probe, no `bun test`, no full check chain, no live model provider. The `lat` CLI was not installed, so `lat.md/` was read directly and `grep` was used for lookups. Every prompt citation was re-derived with glob/grep/read before being used; where a cited symbol had been renamed or split (e.g. `stageForStandGdd`, `advanceCropStandTick`, `canonicalPollinationFactor`, `settledLotPriceCents`), the current location was found and used.

Recorded probe context for a future authorised run: seed `farmbench`, ruleset `standard`, opening `buildStartingState(catalog)` (one 40-acre field with default zones), horizon 365 days.

## Sources read

- `lat.md/`: `crops.md`, `crop-operations.md`, `catalog-domains.md`, `core-primitives.md`, `flowers.md`, `tool-domains.md` (targeted), plus `AGENTS.md`.
- Catalog: `catalog/data/crops/sunflower.json`, `grain-handling.json`, `products/seed.json`, `equipment.json`, `markets/markets.json`; `catalog/schemas.ts`, `catalog/crops.ts`, `catalog/seed-populations.ts`.
- Engine: `timing-curves.ts`, `yield.ts`, `crop-quality.ts`, `phenology.ts`, `bees.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`, `market-sale-paths.ts`, `elevator.ts`, `markets.ts`, `market-system.ts`, `specialty-contracts.ts`, `crop-zones.ts`, `crop-zone-commit.ts`, `scheduler/index.ts`, `scenario.ts`, `calibrated-finance.ts`, `nutrient-demand.ts`, `nutrient-recommendations.ts`, `field-history.ts`.
- Tools/state: `tools/registry/observability.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/markets-specialty.ts`, `tools/registry/storage.ts`, `tools/registry-work-order-planting.ts`, `state/invariants.ts`.

## Evidence classes

- **source-verified:** read directly from the current tree in this session.
- **committed-artifact:** committed JSON/lat docs - used, but dated evidence, not proof of today's behaviour.
- **runtime-probed:** none.
- **historical:** prior audit conclusions - not used to establish current status.

## Unverified claims / uncertainty

- Exact line ranges inside large functions (e.g. `contractSettlementMode` region) were cross-checked where cited; symbol-level references are used where a precise line could not be confirmed.
- Whether the paid-hive boost is economically justified is unresolved (hive fee not reconciled against the +7.5% cap).
- Whether the 2,200 lb/ac ceiling can actually be exceeded in a run depends on factors that can exceed 1 only in some soil/variety combinations; recorded as a Low finding, not proven.

## Probes not performed

- No fixed-seed 365-day sunflower run.
- No public-dispatcher probe.
- No `bun test` / check chain.
- No live model provider.
- No second-season replay (the zoned lot-id collision is source-derived, not observed).

## Prior items checked

- The prompt's "Resolved" list (water-stress diagnostics live, caller-controlled sale pricing fixed, `MULCH_BONUS_CROPS` consumed at harvest, pollination response live via `bees.ts` and harvest) was checked against current source and is consistent - `MULCH_BONUS_CROPS` includes sunflower and is consumed at `crop-completion.ts:977-997`; pollination is computed at flowering (`agronomy.ts:1345-1356`) and fed to the stand (`:2047`). None of these were re-reported as open.
- The shared Sclerotinia host group with dry bean is source-verified (`crop-quality.ts:1624-1630`), not just catalog text.
