# Verification — Potatoes

## Evidence boundary

- Fixed persona context: seed `farmbench-entity-audit-potato`, ruleset `standard`, opening scenario `standard`, horizon 365 days (one crop year). This is the recorded audit context, not a run result.
- Direct reads only of current `src/farmbench/**`, current non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. `plans/`, `deferred/` and prior audit folders were not used to establish current status.
- `bun test`, the full check chain and any live model provider were **not** run. No fixed-seed public-dispatcher probe was run (no operator authorization). All dispatcher-path statements are therefore `runtime-probed: NOT RUN`; the audit claims only what source proves.
- The previous committed deliverables in this folder are dated evidence (`committed-artifact`, 2026-11-28). They were read to preserve finding IDs and suggest probes; every claim was re-derived from current source before being restated.
- Labels used: **source-verified** (current tree), **committed-artifact** (dated prior artifact/design doc), **runtime-probed** (not run), **historical** (stale prompt/design claim retained deliberately).

## Source checks performed

- Catalog: `src/farmbench/catalog/data/crops/potato.json`, `catalog/data/grain-handling.json#potato`, `catalog/data/equipment.json:829,856`, `catalog/data/markets/markets.json:3-88`, `catalog/crops.ts:218`.
- Timing and quality: `src/farmbench/engine/timing-curves.ts:320-400,906-940,991-1036`, `crop-quality.ts:49-187,1358-1409`, `crop-completion.ts:1145-1183,199-202`.
- Pollination and grading: `src/farmbench/engine/bees.ts:491-545`, `agronomy-field-weather.ts#canonicalPollinationFactor`, `crop-completion-harvest.ts:1004,1047`, `grade-discounts.ts#GRADE_DISCOUNTS`, `market-sale-paths.ts:205-290`.
- Observation and invariants: `observe-views.ts:1488-1517`, `observability.ts:441,972,1480`, `observe.ts:2702`, `scoring.ts:968`, `state/invariants.ts:115`.
- Design-map context (committed-artifact): `lat.md/crops.md`, `lat.md/crop-operations.md`, `lat.md/flowers.md`, `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/navigation.md`, root `README.md`/`CHANGELOG.md`.




## Reproducibility boundary

A source-only audit can establish a defect, a missing caller, a stale magnitude or an arithmetic impossibility (for example a window outside the 365-day horizon). It cannot establish that a dispatcher path succeeds, that a specific seed is profitable, or that the current tree still behaves as a committed artifact did. No such claim is made here.

## Scope compliance

No source, test, catalog, configuration, prompt, golden/reference artifact or `lat.md/` file was modified. Only this entity's `prompt_results/entity-readiness/crops/potato/` folder was rewritten.
