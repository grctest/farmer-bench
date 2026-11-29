# Verification — Barley (spring type)

## Evidence boundary

- Fixed persona context: seed `farmbench-entity-audit-barley`, ruleset `standard`, opening scenario `standard`, horizon 365 days (one crop year). This is the recorded audit context, not a run result.
- Direct reads only of current `src/farmbench/**`, current non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/` and prior audit folders were not used to establish current status.
- `bun test`, the full check chain and any live model provider were **not** run. No fixed-seed public-dispatcher probe was run (no operator authorization). All dispatcher-path statements are therefore `runtime-probed: NOT RUN`; the audit claims only what source proves.
- The previous committed deliverables in this folder are dated evidence (`committed-artifact`, 2026-11-28). They were read to preserve finding IDs and suggest probes; every claim was re-derived from current source before being restated.
- Labels used: **source-verified** (current tree), **committed-artifact** (dated prior artifact/design doc), **runtime-probed** (not run), **historical** (stale prompt/design claim retained deliberately).

## Source checks performed

- Catalog and identity: `src/farmbench/catalog/schemas.ts:43-61` (`CROP_IDS`), `src/farmbench/catalog/data/crops/barley.json`, `src/farmbench/catalog/data/grain-handling.json` (barley profile), `src/farmbench/engine/specialty-contracts.ts:689` (`malting_barley`).
- Timing and grading: `src/farmbench/engine/timing-curves.ts:320-400,906-940,991-1066`, `src/farmbench/engine/crop-nutrients.ts:127`, `src/farmbench/engine/crop-quality.ts:1535,1561-1610,1358-1385`.
- Execution and settlement: `src/farmbench/engine/crop-completion-harvest.ts:283-311,539-543,683-700,1037-1140`, `src/farmbench/engine/market-sale-paths.ts:205-290`, `src/farmbench/engine/grade-discounts.ts`.
- Observation and invariants: `src/farmbench/tools/registry/observability.ts:441,635-651,1480`, `src/farmbench/engine/observe.ts:2702`, `src/farmbench/engine/scoring.ts:968`, `src/farmbench/engine/state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/land-water.md`, `lat.md/weather.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, root `README.md`/`CHANGELOG.md`.




## Reproducibility boundary

A source-only audit can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility (for example a window outside the 365-day horizon). It cannot establish that a dispatcher path succeeds, that a specific seed is profitable, or that the current tree still behaves as a committed artifact did. No such claim is made here.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only this entity's `prompt_results/entity-readiness/crops/barley/` folder was rewritten.
