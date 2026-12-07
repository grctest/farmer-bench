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
