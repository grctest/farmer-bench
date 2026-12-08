# Verification – sorghum

## Method

Source-first audit. I read the prompt in full, then read `lat.md` design docs by grep for sorghum-relevant sections (`crops.md`, `crop-operations.md`, `weather.md`, `catalog.md`, `land-water.md`) and read the TypeScript modules directly. Every named symbol was located with `grep` and its callers checked before a claim was graded. No `bun test`, no full check chain, no model provider, no `lat` CLI (not installed), no runtime probe.

## Sources read

- Prompt: `prompts/plan-prompt/crops-06-sorghum.md`
- Catalog: `catalog/data/crops/sorghum.json`, `catalog/data/grain-handling.json` (sorghum profile), `catalog/data/equipment.json` (corn header), `catalog/data/markets/markets.json`, `catalog/data/realism/calibration.json`
- Source: `catalog/crops.ts`, `catalog/schemas.ts`, `catalog/seed-populations.ts`, `core/units.ts`, `engine/yield.ts`, `engine/timing-curves.ts`, `engine/crop-zones.ts`, `engine/crop-quality.ts`, `engine/nutrient-demand.ts`, `engine/nutrient-recommendations.ts`, `engine/crop-nutrients.ts`, `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/harvest.ts`, `engine/harvest-moisture.ts`, `engine/drying.ts`, `engine/storage-logistics.ts`, `engine/market-system.ts`, `engine/markets.ts`, `engine/market-sale-paths.ts`, `engine/elevator.ts`, `engine/machinery.ts`, `engine/machinery-system.ts`, `engine/field-history.ts`, `engine/agronomy.ts`, `engine/phenology.ts`, `engine/scenario.ts`, `engine/bin-entry.ts`, `engine/state/invariants.ts`
- Docs: `lat.md/crops.md`

## Evidence classes used

- **source-verified** – read directly in current source/catalog.
- **committed-artifact** – none relied upon.
- **runtime-probed** – none.
- **historical** – prior prompt text (the "no Ky entry" premise), treated as dated, not authoritative.

## Unverified claims

- Economic viability of a sorghum season (profit, terminal state, break-even) – depends on a fixed-seed run.
- That a Jul 5 planting reaches maturity before frost in a specific seed's weather year.
- Exact numeric magnitudes of combine loss, drying cost, rot rate and mycotoxin for sorghum.
- That the drought-hedge thesis produces higher profit than corn on a hot dry site (curves verified, economics not).

## Probes not performed

- No `bun test`, no full check chain, no model provider, no public-dispatcher probe, no `lat` CLI.
- No `lat check` (CLI unavailable).

## Prior items checked

- "Advisory-only stress helper" – resolved: `waterStressKyDiagnostics` reaches observation/tool paths; `WATER_STRESS_KY` is explicit for sorghum.
- "Caller-controlled sale pricing" – resolved by `settledLotPriceCents` (`market-sale-paths.ts:474`).
- "`MULCH_BONUS_CROPS` in timing-curves and consumed at harvest" – confirmed (`timing-curves.ts:1145`).
- "Grain handling resolves to correct crop profile" – confirmed (sorghum profile present in `catalog/data/grain-handling.json:115-129`).
- The prompt's "no `WATER_STRESS_KY` entry" – **not** true in current source (SOR-01).

## Enhancement pass

Re-verified against the current tree (source-only; no runtime probe):

- `SOR-01`: read `engine/yield.ts:180-300`; the explicit `sorghum: { overall: 0.65 }` entry, the crop mapping and the stage mapping all persist.
- `SOR-02`: read `engine/markets.ts:225-325` and `catalog/data/crops/sorghum.json`; the fallback literal is still 500 versus the catalog 450.
- `SOR-03`: grep `plantingRotationQuality|withPlantingHistoryQuality`; only the definitions and the internal `:680` call remain.
- New: traced `engine/crop-zone-commit.ts:220-580` and `engine/crop-zones.ts:466-573`, `:985-1164`; zone harvest uses the generic grain ladder and `ZONE_SAFE_MOISTURE_PCT` 15.5 without the sorghum settlement (`NEW-01`).

Queries used: grep for `WATER_STRESS_KY`, `waterStressCropIdFor`, `plantingRotationQuality`, `withPlantingHistoryQuality`, `ZONE_SAFE_MOISTURE_PCT`, `harvestZone`; reads of the files above.

Evidence classes in this pass: source-verified for every disposition; committed-artifact for catalog rows; runtime-probed: none. Not re-verified: any numeric runtime outcome (yield, loss, cash) - runtime not re-probed.
