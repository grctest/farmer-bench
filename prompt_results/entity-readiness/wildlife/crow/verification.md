# Crow pressure — verification record (re-run 2026-11-28)

## What was verified

- Direct reads at HEAD `b22a8a34` of `wildlife.ts`, `pests.ts#economicThresholdPressure`, `agronomy.ts#fieldPestQuality`, `tick.ts#runTick`, `observe.ts`, `state/field-state.ts`, `tools/registry/wildlife.ts`, `tools/registry.ts`, `tools/registry-types.ts`, `tools/input-schema-fallbacks.ts` + `.json`, `runner/tool-validation.ts`, `runner/dispatcher.ts`, `lat.md/precision-agronomy.md`, `lat.md/tool-catalog.md`, `lat.md/tools.md`, `lat.md/remediation-state.md`, `README.md`, `CHANGELOG.md`.
- Symbol/line citations in all eight stage docs, including crow arithmetic (0.194 damage floor vs 0.049 published floor), profile window 40–260 vs prompt 40–140, and the bird_netting-only control set.
- Git history for the payback-flag change (`d65e9624`, 2026-11-28) and schema key membership of `enforcePayback`.

## What was NOT verified

- No `bun test`, no `lat check`, no full check chain, no public-dispatcher invocation, no live model provider, no fixed-seed 365-day run.
- No runtime proof of scout/install success or tick/year-boundary persistence.
- Prior audit folders are **historical** only.

## Evidence classification

| Class | Used for |
|---|---|
| source-verified | All stage claims, values, line numbers and schema-membership check (direct reads, 2026-11-28) |
| committed-artifact | Commit `d65e9624` as dated evidence of the payback-flag change, not runtime proof |
| runtime-probed | None |
| historical | Pre-existing `prompt_results/entity-readiness/**`, not used for status |

## Verdict reconciliation

Overall **Partially functional**: technical loop source-verified present (`bird_netting` targets `crow`; damage reaches persisted `pestQuality`), but prompt formula/window/constant are stale, thresholds diverge, payback is advisory by default, and the enforcement flag is blocked by both schemas. Economics and durability not runtime-established.
