# Verification — Alfalfa (perennial forage)

## Evidence boundary

- Persona context recorded: seed `farmbench-entity-audit-alfalfa`, ruleset `standard`, opening scenario `standard`, horizon 365 days. No dispatcher probe was run (`runtime-probed: NOT RUN`); no `bun test`, full check chain or live model provider.
- Direct reads of current `src/farmbench/**`, non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used to establish current status.
- Labels: **source-verified** (current tree), **committed-artifact** (prior deliverable/design map), **historical** (stale prompt claim), **runtime-probed: NOT RUN**.
- The previous committed deliverables in this folder (2026-11-28) were read to preserve IDs and suggest probes; each claim was re-derived from current source.

## Source checks performed

- Catalog: `catalog/data/crops/alfalfa.json`, `catalog/data/grain-handling.json#alfalfa`, `catalog/seed-populations.ts:69,106-110`, `catalog/schemas.ts:43-61`.
- Quality/timing: `engine/crop-quality.ts:513-560,606-611,857-885,1358-1409`, `engine/timing-curves.ts:120-130,906-940`, `engine/field-history.ts:107-157`.
- Forage seam and settlement: `engine/forage.ts:113-119,408-540,630-810`, `tools/registry-work-order-forage.ts`, `engine/crop-completion.ts:900-905`, `engine/crop-completion-harvest.ts:155-179`, `engine/harvest.ts#harvestToInventory`, `engine/market-sale-paths.ts:205-290`, `engine/grade-discounts.ts`.
- Observation/invariants: `tools/registry/observability.ts:441,866-882,1480`, `engine/observe.ts:2702`, `engine/scoring.ts:968`, `engine/state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/crops.md` (Forage enterprise), `lat.md/crop-operations.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, root `README.md`/`CHANGELOG.md`.


## Reproducibility boundary

Source-only reasoning can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility; it cannot establish dispatcher success, a specific seed's profitability, or that a committed artifact still behaves identically. None of those claims is made.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only `prompt_results/entity-readiness/crops/alfalfa/` was rewritten.
