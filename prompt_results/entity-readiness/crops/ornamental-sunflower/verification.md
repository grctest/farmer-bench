# Verification — `sunflower_flowers`

## Method
Source-first audit of the current TypeScript tree under `src/farmbench`, plus direct reads of `lat.md/` design docs and the sunflower_flowers catalog JSON. `lat` CLI not installed, so direct reads and `grep`/`glob` replaced semantic search. I read the prompt in full, identified every named helper, and searched for its production caller. I focused on the four entity-specific risk seams: (1) genuine separation from oilseed `sunflower`, (2) the bloom-stage cut gate, (3) the `fs25_boosted` pollination response, and (4) the stem/bunch unit and cold chain.

## Sources read (representative)
- `src/farmbench/catalog/schemas.ts`, `seed-populations.ts`, `equipment.ts`, `data/crops/sunflower_flowers.json`, `data/grain-handling.json`, `data/markets/markets.json`, `data/products/seed.json`, `data/varieties/varieties.json`.
- `src/farmbench/engine/flower-contract.ts`, `flower-quality.ts`, `flower-enterprise.ts`, `bees.ts`, `value-added-processing.ts`.
- `src/farmbench/engine/crop-completion.ts`, `crop-completion-harvest.ts`, `crop-quality.ts`, `phenology.ts`, `yield.ts`, `timing-curves.ts`, `infrastructure-assets.ts`, `market-sale-paths.ts`, `markets.ts`, `agronomy.ts`, `state/invariants.ts`.
- `src/farmbench/engine/scheduler/work-orders.ts`, `scheduler/index.ts`, `scheduler/capacity.ts`, `scheduler/machine-capability.ts`, `labor.ts`.
- `src/farmbench/tools/registry/observability.ts`, `field-work.ts`, `registry-work-order-harvest.ts`, `storage.ts`, `market-channels.ts`, `markets-tool-sell-spot.ts`, `markets-specialty.ts`, `diversification.ts`, `structures.ts`.
- `lat.md/`: crops, crop-operations, flowers, catalog, catalog-domains, land-water, weather, nutrient-herd-detail, scheduler, machinery-labor, marketing-channels, events-markets, finance, enterprise-economics, tool-catalog, tool-domains, tool-plumbing.

## Evidence classes
- source-verified: majority of claims (file:symbol cited).
- committed-artifact: catalog JSON (display name, GDD, market rows, yield).
- historical: prompt absence claims and caveat list.
- runtime-probed: **none**.

## Unverified claims / uncertainty
- Feasibility of a bloom cut within the season is arithmetic from constants, not a mounted run.
- Whether a harvest activates in a default run depends on owning a `flower_cutter` and a crew; not executed.
- Pollination's quantitative effect on final grade in a real season is traced through `pollinationFactor` → `cumulativeQuality`, but not run.
- I did not read every `lat.md` section line-by-line.
- Economic conclusions are arithmetic from published constants.

## Probes not performed
- No `bun test`, no full check chain, no live model provider, no public-dispatcher probe (no operator authorisation). All runtime behaviour is "not re-probed".

## Prior items checked
- OS-02 absence premise: resolved (distinct id + catalog row). OS-04 cut counter: resolved in current source. OS-01 cooling: still open (OS-COOL-01). OS-03 dried-flower alias: recorded (OS-ALIAS-01).

## Enhancement pass

**Re-verified (source-verified, current tree):** OS-COOL-01 (`crop-completion.ts:1445-1478,1479-1550`; `crop-quality.ts:1253-1290`), OS-RAIN-01 (`crop-completion.ts:1441-1442`; `crop-quality.ts:872-884`), OS-INSURE-01 (`timing-curves.ts:956-971,1019-1028`), OS-OBS-01 (`observability.ts:685-701`; `flower-quality.ts:104-120`), OS-ALIAS-01 (`value-added-processing.ts:157-195,228-231`), OS-GUIDE-01 (`observability.ts:1780-1845`), OS-NAME-01 (`sunflower_flowers.json:3`), OS-OP-01 (`scheduler/work-orders.ts:93`; `scheduler/index.ts:258`), plus the live `fs25_boosted` pollination mapping (`bees.ts:608,646`).

**Corrections:** OS-ECON-01 cooler operating ~$4,000/yr -> ~$6,242/yr (`1,710¢/day` at the published setpoints) and labour precision; OS-SCL-01 cited lines -> `observability.ts:658-667`, host map `crop-quality.ts:1629`.

**New:** NEW-01..03 (shared root causes with CF-NEW-01..03).

**Could not be re-verified:** bloom-cut feasibility, hive effect on realised grade, and full-year economics - no runtime, no dispatcher probe. Runtime not re-probed.

**Queries used:** `grep cut_flowers`, `grep fs25_boosted|sunflower_flowers: [`, `grep floweringHotDays`, `grep evaluateFlowerQuality`, `grep predictedFloweringDay`, `grep flowerCoolerCapacityGate|flowerCoolingGate|hold_flowers`, direct reads of `sunflower_flowers.json`, `flower-enterprise.ts`, `flower-quality.ts`, `bees.ts`, `value-added-processing.ts`, `infrastructure-assets.ts`, `observability.ts`, `markets.json`, `grade-discounts.ts`.

**Evidence classes:** source-verified for re-checked claims; committed-artifact for catalog facts; no runtime-probed evidence. `lat` CLI was not run.
