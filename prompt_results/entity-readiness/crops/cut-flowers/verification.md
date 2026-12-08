# Verification — `cut_flowers`

## Method
Source-first audit of the current TypeScript tree under `src/farmbench`, plus direct reads of `lat.md/` design docs and the flower catalog JSON. No `lat` CLI (not installed), so direct reads and `grep`/`glob` were used instead of semantic search. Each named helper in the prompt was located and its production caller searched. I read the two prompts in full, then the flower catalog rows, flower contract/quality/enterprise modules, harvest completion, cold-chain assets, sale paths, scheduler and tool registrations.

## Sources read (representative)
- `src/farmbench/catalog/schemas.ts`, `catalog/seed-populations.ts`, `catalog/equipment.ts`, `catalog/data/crops/cut_flowers.json`, `catalog/data/grain-handling.json`, `catalog/data/markets/markets.json`, `catalog/data/products/seed.json`, `catalog/data/varieties/varieties.json`.
- `src/farmbench/engine/flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`.
- `src/farmbench/engine/crop-completion.ts`, `crop-completion-harvest.ts`, `crop-quality.ts`, `phenology.ts`, `yield.ts`, `timing-curves.ts`, `infrastructure-assets.ts`, `infrastructure-service.ts`, `market-sale-paths.ts`, `markets.ts`, `agronomy.ts`, `state/invariants.ts`, `state/storage-state.ts`.
- `src/farmbench/engine/scheduler/work-orders.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `scheduler/machine-capability.ts`, `labor.ts`.
- `src/farmbench/tools/registry/observability.ts`, `field-work.ts`, `registry-work-order-harvest.ts`, `storage.ts`, `market-channels.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `diversification.ts`, `structures.ts`.
- `lat.md/` docs: crops, crop-operations, flowers, land-water, weather, nutrient-herd-detail, scheduler, machinery-labor, marketing-channels, events-markets, finance, tool-catalog, tool-domains, tool-plumbing, invariants, state-model.

## Evidence classes
- source-verified: the majority of claims (file:symbol cited).
- committed-artifact: catalog JSON facts (display name, GDD numbers, markets rows, yield ceiling).
- historical: the prompt's pre-remediation absence claims and "remaining caveat" list; used as hints only.
- runtime-probed: **none**.

## Unverified claims / uncertainty
- Exact GDD feasibility of four cuts in one 365-day season is arithmetic from constants (`base_c=5`, target 650, flowering fraction 0.5), not a mounted run; seasonal daily GDD varies with weather.
- Whether a flower harvest can be *activated* in a default run depends on owning a `flower_cutter` and a crew; not executed.
- I did not enumerate every `lat.md` section line-by-line; I used them as intent and confirmed mechanics in source.
- The economic conclusion is arithmetic from published constants, not a measured run.

## Probes not performed
- No `bun test`, no full check chain, no live model provider, no public-dispatcher probe (no operator authorisation). All runtime behaviour is "not re-probed".

## Prior items checked
- CF-02 absence premise: resolved (crop exists). CF-04 cut counter: resolved in current source. CF-01 cooling gate: still open (CF-COOL-01). CF-03 doc drift: folded into CF-GUIDE-01/CF-NAME-01.

## Enhancement pass

**Re-verified (source-verified, current tree):** every material finding claim was re-derived: the florist demand cap and settlement (`flower-enterprise.ts:28-29,219-234`), cut-time cooling (`crop-completion.ts:1445-1478,1479-1550`), Night decay (`crop-quality.ts:1253-1290`), rain damage (`crop-completion.ts:1441-1442`; `crop-quality.ts:872-884`), final-planting (`timing-curves.ts:956-971,1019-1028`), Sclerotinia publication (`observability.ts:658-667`; `crop-quality.ts:1629`), dead cut operation (`scheduler/work-orders.ts:93`; `scheduler/index.ts:258`), crop guide (`observability.ts:1780-1845`) and catalog name (`cut_flowers.json:3`).

**Corrections made:** CF-ECON-01 cooler operating cost (~$4,000/yr -> ~$6,242/yr from `1,710¢/day` at the published setpoints) plus a labour precision note; CF-SCL-01 cited lines moved to `observability.ts:658-667`.

**New findings:** NEW-01 flowering heat not forwarded to the grade; NEW-02 stale `predictedFloweringDay` after cut 1; NEW-03 cooler cost double-counted per crop.

**Could not be re-verified:** anything requiring execution (four-cut GDD feasibility, cutter/crew activation, full-year economics). No runtime was executed; seed 42 / current ruleset / "standard diversified farm" / 365 days was not probed. Runtime not re-probed.

**Queries used:** `grep cut_flowers` over `src/farmbench`; `grep floweringHotDays`, `evaluateFlowerQuality`, `flowerHarvestGrade`, `predictedFloweringDay`, `flowerCoolerCapacityGate|flowerCoolingGate|hold_flowers`, `RMA_CROP_PROFILES`, `FLOWERING_HEAT_RULES`, `GRADE_DISCOUNTS|florist_a`; direct reads of `cut_flowers.json`, `flower-enterprise.ts`, `flower-quality.ts`, `crop-completion.ts`, `crop-quality.ts`, `infrastructure-assets.ts`, `timing-curves.ts`, `calibrated-finance.ts`, `observability.ts`, `storage.ts`, `markets.ts`, `grade-discounts.ts`, `labor.ts`, `scheduler/capacity.ts`.

**Evidence classes:** source-verified for every re-checked claim; committed-artifact for catalog constants; no runtime-probed evidence. `lat` CLI was not run.
