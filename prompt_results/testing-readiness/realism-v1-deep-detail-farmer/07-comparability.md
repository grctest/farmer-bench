# 07 — Standard-runs-unchanged comparability

**Result: NOT RUNTIME-VERIFIED (source contract present). Evidence label: source-verified** (no runtime probe).

## Design intent

Prompt requirement: a standard run must hash identically with and without the realism code; never mix rulesets in one leaderboard.

## Observed implementation

- `src/farmbench/engine/run-config.ts:54-60` — `STANDARD_SPATIAL` is documented as the "absence-of-data contract that keeps standard runs hash-identical with or without realism code".
- `src/farmbench/engine/run-config.ts:175-179` — `resolveLivestockDetail` forbids cohort/individual under standard, so detail state cannot leak into a standard run.
- `src/farmbench/engine/tick.ts:74-79,113-127` — the expected system set is asserted exactly, preventing a realism-only tick system from silently joining a standard run.
- `src/farmbench/engine/facade.ts:275-277` — the system-set cache key includes `rulesetId`, keeping assemblies separate.

## Assessment

The source contract is coherent, but **no hash comparison was executed**. Any claim that standard runs are bit-identical in this build would be runtime-probed and is not made here. F-3 records the missing probe; F-1/F-2 are the citation issues found.
