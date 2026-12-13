# Ornamental-sunflower verification

## Method

Source-first audit of the current `src/farmbench` tree; `lat.md/*.md` read as intent. No `bun test`, no full check chain, no live provider, no dispatcher probe.

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended: 365-day `standard` run, seed 1, ornamental sunflower block with hired hives, three bloom cuts, cooler holding, florist settlement. Plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- `src/farmbench/catalog/data/crops/sunflower_flowers.json`; `catalog/schemas.ts`, `catalog/crops.ts`, `catalog/seed-populations.ts`
- `src/farmbench/catalog/data/grain-handling.json`, `products/seed.json`, `equipment.json`
- `src/farmbench/engine/bees.ts`, `phenology.ts`, `yield.ts`, `markets.ts`, `market-sale-paths.ts`, `crop-quality.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`, `infrastructure-assets.ts`, `crop-kill-gates.ts`, `agronomy.ts`, `nutrient-demand.ts`, `crop-nutrients.ts`, `timing-curves.ts`, `scheduler/index.ts`, `scheduler/machine-capability.ts`, `value-added-processing.ts`, `state/invariants.ts`
- `src/farmbench/tools/registry/observability.ts`, `storage.ts`, `markets.ts`

## Evidence classes

- **source-verified**; **committed-artifact** (catalog/lat.md); **historical** (prompt notes, prior IDs OS-01/OS-03/OS-04); **runtime-probed** none.

## Prior items checked

- **OS-02 absence premise:** resolved - distinct id with catalog row, seed and plug SKUs, bunch unit (`schemas.ts`, `seed-populations.ts:173`, `markets.ts:313`).
- **OS-01 "no hard cooling gate at stem cut":** partially stale - `flowerCoolingGate` is called at completion. The remaining gap is capacity/physical linkage, renumbered OS-02.
- **OS-03 dried-flower alias scope:** examined `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.dried_flowers` and `#rawLotQuantityKg`. Flower input aliases are the two flower ids, the source must be an ornamental bunch lot, and bunches convert to kg through `flowerBunchesToPounds`. No oilseed collapse found; not re-reported as a defect.
- **OS-04 cut counter:** **not reproducible** - `flowerCutting.cutsThisYear` and `gddToNextCut` are published in field status. Prompt-drift.

## Unverified claims / uncertainty

- Whether three cuts complete in 365 days.
- Net economics at field vs plot scale.
- Whether pollination should affect grade (design intent) or only bunch count.

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`.
