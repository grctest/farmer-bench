# Verification — Cover crop mixes

## Evidence boundary

- Persona context recorded: seed `farmbench-entity-audit-cover-mix`, ruleset `standard`, opening scenario `standard`, horizon 365 days. No dispatcher probe (`runtime-probed: NOT RUN`); no `bun test`, check chain or live model provider.
- Direct reads of current `src/farmbench/**`, non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` excluded as current status.
- Labels: **source-verified**, **committed-artifact** (prior deliverable/design map), **historical** (stale prompt claim), **runtime-probed: NOT RUN**.
- Previous committed deliverables in this folder were read to preserve finding IDs and suggest probes; each claim was re-derived from current source before being restated.

## Source checks performed

- Catalog: `catalog/data/crops/cover_mix.json`, `catalog/seed-populations.ts:74-76,127-131`, `catalog/data/grain-handling.json#cover_mix`, `catalog/data/markets/markets.json:3-88`, `catalog/schemas.ts:43-61`.
- Seams: `engine/crop-operations.ts:1019-1185,1233`, `engine/intercropping.ts#INTERCROP_PROFILES/#grazeCoverCrop/#terminateIntercrop`, `tools/registry/intercropping.ts:26-121`, `engine/soil.ts#coverCropNitrogenCredit`, `engine/crop-quality.ts:606-611,1395-1406`.
- Timing and sale refusal: `engine/timing-curves.ts:127-136,906-940`, `engine/harvest.ts#harvestToInventory:548-555`, `engine/market-sale-paths.ts#settledLotPriceCents:205-290`, `engine/markets.ts:537-539`.
- Observation/invariants: `engine/observe.ts:2702`, `tools/registry/observability.ts:441,1480`, `engine/scoring.ts:875,968`, `engine/state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/crops.md` (Intercropping, Tillage), `lat.md/crop-operations.md`, `lat.md/plan-prompts.md`, `lat.md/agent-readiness.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/navigation.md`, root `README.md`/`CHANGELOG.md`.


## Reproducibility boundary

Source-only reasoning can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility. It cannot establish dispatcher success, a specific seed's profitability, or that a committed artifact still behaves identically. No such claim is made.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only `prompt_results/entity-readiness/crops/cover-mix/` was rewritten.
