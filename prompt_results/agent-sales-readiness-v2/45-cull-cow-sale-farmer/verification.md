# Verification - 45 cull cow sale farmer

## Method

- Source-only audit. Runtime **not re-probed** (no dispatcher probe, no seeded
  run, no live model provider), per `prompt_results/_rerun/RULES.md`.
- Read `README.md`, `lat.md/livestock.md`, `lat.md/marketing-channels.md`,
  `lat.md/community-welfare.md#Animal care` and the livestock-systems movement
  section they reference, plus the cited source files.
- Live caller chains traced:
  - `manage_livestock action=sell` (`src/farmbench/tools/livestock/livestock.ts:92`)
    -> `sellLivestock` (`src/farmbench/tools/livestock/registry-livestock.ts:2720`)
    -> `cullQuoteForHerd` (`:2588`) -> `defaultCullPriceCentsPerHead`
    (`src/farmbench/engine/livestock-breeding.ts:148`) -> `cullPriceCurve`
    (`src/farmbench/engine/livestock-ration.ts:1439`) -> `liveHeadSaleGateBlock`
    (`src/farmbench/engine/livestock-sale-gate.ts:653` -> `saleGateForHerd`
    `src/farmbench/engine/livestock-cohorts.ts:1708`) -> `transportWelfare`
    (`src/farmbench/engine/livestock-welfare.ts:331`) -> cash posting
    (`registry-livestock.ts:2960-2982`).
  - `cull_livestock` (`src/farmbench/tools/registry/animal-care.ts:960`) ->
    `defaultCullPriceCentsPerHead` (`:1048`) -> `recordSale` (`:267`).
  - Observation cull slice (`src/farmbench/engine/observe-views.ts:1120-1155`).
- Every finding cites a file/symbol pair and caller chain; no probe findings
  are claimed.

## Environment

- No Input/output error (EIO) was encountered on any path in this prompt.
- No source, test, catalog, configuration or `lat.md/` file was modified.

## Evidence limits

- Cash/herd deltas over a season were not measured at runtime.
- The price divergence between the two cull outlets is derived from their code
  paths, not observed in a run.
