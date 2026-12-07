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
