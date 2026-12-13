# Cut-flowers verification

## Method

Source-first audit of the current `src/farmbench` tree. `lat.md/*.md` read directly as intent; TypeScript read via glob/grep/read as ground truth. No `bun test`, no full check chain, no live model provider, no dispatcher probe (unattended batch rules).

## Persona record

- **Seed / ruleset / scenario / horizon:** none executed. Intended persona: 365-day `standard` run, seed 1, 40-ac block of `cut_flowers`, four Celsius GDD cuts with a flower cutter and crew, bunches held at 3.5 °C / 92.5% RH and settled through florist demand. Recorded as a plan only.
- **Runtime:** `not re-probed` everywhere.

## Sources read

- `src/farmbench/catalog/data/crops/cut_flowers.json`; `catalog/schemas.ts`, `catalog/crops.ts`, `catalog/seed-populations.ts`
- `src/farmbench/catalog/data/grain-handling.json`, `products/seed.json`, `equipment.json`
- `src/farmbench/engine/phenology.ts`, `flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`, `crop-completion.ts`, `crop-completion-harvest.ts`, `crop-quality.ts`, `crop-zones.ts`, `crop-kill-gates.ts`, `agronomy.ts`, `infrastructure-assets.ts`, `timing-curves.ts`, `market-sale-paths.ts`, `markets.ts`, `harvest.ts`, `harvest-summary.ts`, `nutrient-demand.ts`, `crop-nutrients.ts`, `scheduler/index.ts`, `scheduler/machine-capability.ts`, `state/invariants.ts`, `scoring.ts`
- `src/farmbench/tools/registry/observability.ts`, `storage.ts`, `diversification.ts`, `market-channels.ts`, `markets-specialty.ts`, `registry-work-order-planting.ts`

## Evidence classes

- **source-verified** — read in the current tree.
- **committed-artifact** — catalog JSON / lat.md intent.
- **historical** — prompt's "Current implementation notes" and prior finding IDs (CF-01, CF-03, CF-04, CF-02).
- **runtime-probed** — none.

## Prior items checked

- **CF-01** ("no hard cooling gate at cut"): source now has `flowerCoolingGate` at completion (queues the order). The remaining real gap is capacity/physical link, renumbered CF-02. The prompt note is partially stale.
- **CF-02** (absence premise): confirmed resolved - `cut_flowers` is in `CROP_IDS` (schemas.ts:59), has a full catalog row and `applyFlowerHarvestCompletion` (crop-completion.ts:1365).
- **CF-03** (doc drift to generic harvest): re-checked; flower harvest has its own handler and the guide omission is CF-06.
- **CF-04** (cut counter absent from field status): **not reproducible** - `flowerCutting.cutsThisYear`, `expectedCutsPerYear` and `gddToNextCut` are published at `observability.ts:725-740`. Recorded as prompt-drift, not a finding.
- Prior "flowering heat never reaches the grade": **not confirmed** - `floweringHeatFactor` reaches `thermalQuality` in `agronomy.ts:1983`, which is part of `cumulativeQuality` and therefore the grade.

## Unverified claims / uncertainty

- Whether four cuts actually complete in a 365-day run.
- Net economics at field vs plot scale (CF-01 arithmetic).
- Second-season persistence of the cut counter (source shows year rollover; not run).

## Probes not performed

- No fixed-seed run, no `invokeTool` probe, no `bun test`.
