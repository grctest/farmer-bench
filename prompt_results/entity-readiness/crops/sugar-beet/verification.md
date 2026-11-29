# Verification — Sugar beets

## Evidence boundary

- Persona context recorded: seed `farmbench-entity-audit-sugar-beet`, ruleset `standard`, opening scenario `standard`, horizon 365 days. No dispatcher probe was run (`runtime-probed: NOT RUN`); no `bun test`, full check chain or live model provider.
- Direct reads of current `src/farmbench/**`, non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish current status.
- Labels: **source-verified** (current tree), **committed-artifact** (prior deliverable/design map), **historical** (stale prompt claim), **runtime-probed: NOT RUN**.
- The previous committed deliverables in this folder (2026-11-28) were read to preserve IDs and suggest probes; each claim was re-derived from current source.

## Source checks performed

- Catalog: `catalog/data/crops/sugar_beet.json`, `catalog/data/grain-handling.json#sugar_beet`, `catalog/data/equipment.json:883`, `catalog/schemas.ts:43-61`, `catalog/crops.ts:218`.
- Quality/storage: `engine/crop-quality.ts:307-377,413-510,829-855`, `engine/storage-logistics.ts#binMixingSpoilageShare`, `engine/drying.ts#mycotoxinRiskIndex`, `engine/crop-completion-harvest.ts:1037-1140`.
- Timing/grading/markets: `engine/timing-curves.ts:320-400,906-940,991-1036`, `engine/grade-discounts.ts`, `engine/market-sale-paths.ts:205-290`, `engine/calibrated-finance.ts#RMA_CROP_PROFILES`, `tools/registry/markets-specialty.ts`.
- Observation/invariants: `tools/registry/observability.ts:441,848-857,1480`, `engine/observe.ts:2702`, `engine/scoring.ts:968`, `engine/state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, root `README.md`/`CHANGELOG.md`.


## Reproducibility boundary

Source-only reasoning can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility; it cannot establish dispatcher success, a specific seed's profitability, or that a committed artifact still behaves identically. None of those claims is made.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only `prompt_results/entity-readiness/crops/sugar-beet/` was rewritten.
