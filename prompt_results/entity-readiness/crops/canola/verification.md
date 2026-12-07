# Verification - canola

## Method

Source-first audit of the current `/workspace/farmer-bench` tree. No runtime probe, no `bun test`, no full check chain, no live model provider. The `lat` CLI was not installed, so `lat.md/` was read directly and `grep` used for lookups. Every prompt citation was re-derived with glob/grep/read; renamed/split symbols were located in the current tree before use.

Recorded probe context for a future authorised run: seed `farmbench`, ruleset `standard`, opening `buildStartingState(catalog)` (one 40-acre field with default zones), horizon 365 days.

## Sources read

- `lat.md/`: `crops.md`, `crop-operations.md`, `catalog-domains.md`, `core-primitives.md`, `tool-domains.md` (targeted), plus `AGENTS.md`.
- Catalog: `catalog/data/crops/canola.json`, `grain-handling.json`, `products/seed.json`, `equipment.json`, `markets/markets.json`; `catalog/schemas.ts`, `catalog/crops.ts`, `catalog/seed-populations.ts`.
- Engine: `timing-curves.ts`, `yield.ts`, `crop-quality.ts`, `phenology.ts`, `bees.ts`, `agronomy.ts`, `agronomy-field-weather.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `harvest.ts`, `harvest-moisture.ts`, `drying.ts`, `storage-logistics.ts`, `market-sale-paths.ts`, `elevator.ts`, `markets.ts`, `market-system.ts`, `specialty-contracts.ts`, `crop-zones.ts`, `crop-zone-commit.ts`, `scheduler/index.ts`, `scenario.ts`, `calibrated-finance.ts`, `nutrient-demand.ts`, `nutrient-recommendations.ts`, `field-history.ts`, `core/units.ts`.
- Tools/state: `tools/registry/observability.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `storage.ts`, `registry-work-order-planting.ts`, `state/invariants.ts`.

## Evidence classes

- **source-verified:** read directly from the current tree this session.
- **committed-artifact:** committed JSON/lat docs - dated evidence, not proof of today's behaviour.
- **runtime-probed:** none.
- **historical:** prior audit conclusions - not used to establish current status.

## Unverified claims / uncertainty

- **Open question:** canola is absent from `CONTRACT_DISCOUNTED_CROPS` (`timing-curves.ts:1041-1065`), so unlike sunflower it does not take the shared 0.8x spot fallback when a programme buyer is unsigned. Whether the `canola_oil` specialty outlet prices an unsigned lot down correctly could not be confirmed from source without reading the full specialty settlement; not asserted as a defect.
- Whether the paid-hive boost is economically justified is unresolved (hive fee not reconciled against the +7.5% cap).
- Whether the 60 bu/ac ceiling can actually be exceeded in a run is unproven (Low, shared pattern with sunflower).

## Probes not performed

- No fixed-seed 365-day canola run.
- No public-dispatcher probe.
- No `bun test` / check chain.
- No live model provider.
- No second-season replay (the zoned lot-id collision is source-derived, not observed).

## Prior items checked

- The prompt's "Resolved" list (water-stress diagnostics live, caller-controlled sale pricing fixed, `MULCH_BONUS_CROPS` consumed at harvest, grain handling resolves the correct profile) was checked against current source and is consistent; none were re-reported as open.
- The two canola-specific fixes present in source were confirmed: the 0.65 final stand is applied to yield and published as the emergence target (`crop-completion.ts:1003-1032`), and canola is the sole crop excluded from the legume +2% quality credit (`crop-quality.ts:624-636`, `field-history.ts:61-72`).
