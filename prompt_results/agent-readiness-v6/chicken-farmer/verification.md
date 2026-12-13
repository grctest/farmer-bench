# Verification

## Fixed evidence setup

- Seed: `1` (persona example). Current ruleset. Opening scenario: "standard diversified
  farm". Horizon: 365 days.
- No dispatcher probe, harness run, `bun test`, full check chain or live model provider was
  used. Runtime behaviour is **not re-probed**; every claim is **source-verified** from the
  current tree.
- No mount errors were encountered while reading this project.

## What was verified

- Poultry engine in full: `src/farmbench/engine/poultry.ts:1-1132` (constants, register,
  incubator, hatch, place, light, molt, multipliers, floor eggs, Night programs, alerts,
  observation, next actions).
- Poultry tool: `src/farmbench/tools/registry/poultry.ts:1-279` (schema and every action).
- Night wiring: `src/farmbench/engine/labor-system.ts:540-660` (domain pass order,
  owner-only branch), `src/farmbench/engine/systems.ts:204`.
- Production consumption: `src/farmbench/engine/livestock-tick-helpers.ts:470-560`;
  `src/farmbench/engine/livestock-tick.ts:1540-1640`.
- Acquisition: `src/farmbench/tools/livestock/registry-livestock-sales.ts:1854-2140`,
  `:1660-1730` (caps), `:240-330` (egg sale stages).
- Egg/sale path: `src/farmbench/tools/livestock/registry-livestock-sales.ts:477-780`;
  `src/farmbench/engine/markets.ts:786-870`.
- Health/breeding gates: `src/farmbench/engine/livestock-sale-gate.ts:100-200`, `:476`.
- Housing and constants: `src/farmbench/engine/housing.ts:1-140`;
  `src/farmbench/engine/livestock-constants.ts:27-70`.
- Growth curves: `src/farmbench/engine/livestock-growth.ts:40-150`.
- Catalog rows: `src/farmbench/catalog/data/animals/animals.json` (layer/broiler),
  `src/farmbench/catalog/data/products/livestock.json` (eggs/meat-chicken/spent-hens).
- Chores: `src/farmbench/tools/registry/species-husbandry.ts:25-90`;
  `src/farmbench/engine/species-husbandry.ts:175-330`, `:800-950`;
  capacity comparison `src/farmbench/tools/registry/animal-care.ts:420-510`.
- Orientation surfaces: `src/farmbench/tools/registry/profit-levers.ts:1-80`;
  `src/farmbench/engine/profit-opportunities.ts:170-173`, `:569-573`;
  `src/farmbench/engine/observe.ts:3325`, `:3782`.

## What could not be verified

- The actual seed-1 365-day chicken run: realized lay rate, mortality, egg grades, sale prices, cash and NAV. No runtime probe was authorized.
- The full `manage_livestock` feed/water/collect handlers and the `process_livestock` payout internals were only read at their registration and key branches, not line by line.
- The `get_herd_status` generated handler (no explicit invoke in the entry) was verified as registered only.
- `run_herd_diagnostic` and `schedule_health_programme` were verified as registered; their poultry effects were not traced.

## Queries used

- `grep` over `src/farmbench` for `poultryToolEntries`, `registerPoultryCycle`,
  `advanceHatcheryNight`, `advanceLayerProgramNight`, `layerProductionFactor`,
  `createLaborSystem`, `layerLayMultiplier`, `layerAgeFactor`, `startForcedMolt`,
  `floorEggDegradationFor`, `collectableEggUnits`, `broodinessSuppressionFor`,
  `productUnitsPerHead`, `HERD_HOUSING_CAPS`, `HERD_CAPACITY_CAPS`,
  `HERD_MIN_CAPACITY_CAPS`, `SPECIES_GROWTH_CURVES`, `buyLivestock`, `sellLivestockProduct`,
  `speciesForLivestockProduct`, `livestockSaleGate`, `lienSaleGuard`,
  `perform_species_chore`, `husbandry_task`, `process_livestock`, `send_to_processing`,
  `sell_product`.
- Direct reads of the cited files and of the listed `lat.md` sections.
- `lat search` / `lat locate` returned no sections in this workspace during the run, so
  direct reads and `grep` were used instead.

## Evidence-class summary

| Class | Count |
| --- | --- |
| source-verified | all 8 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Notes on the prompt's "current implementation notes"

The prompt lists `poultryNextActions`, `poultryFlockObservation` and
`procedureAdjustedSaleCents` as new symbols: all three exist
(`src/farmbench/engine/poultry.ts:999`, `:1056`;
`src/farmbench/engine/livestock-sale-gate.ts:151`). It also lists CHK-01 (no fixed-seed
layer/broiler-only margin) as still open; this audit confirms that no fixed-seed margin
exists and reports it in stage 8.
