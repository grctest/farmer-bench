# Verification: night mutation gate

## What verified

- Night gate exists in `invokeToolCore` (`src/farmbench/runner/dispatcher.ts:1153-1173`).
- It exempts read-only tools (`isReadOnlyTool`, `registry-types.ts:128-131`) and
  `end_phase`/`end_day`.
- Batch iteration re-enters the gate per atomic call (`dispatcher.ts:1708-1716`).
- Alias/argument normalization happens after the gate (`dispatcher.ts:1272`).
- `invokeDryRun` is side-effect free by construction (`src/farmbench/tools/dry-run.ts:27-57`).
- Tool availability ignores interactivity (`registry.ts:730-732,747-771`).

## What did not verify

- No fixed-seed 365-day Night probe was run (not authorized); runtime not re-probed.
- No live-model session was run.

## Search queries used

- `grep invokeDryRun|dryRun|dry_run` over `src/farmbench/tools`.
- `grep PHASE_WINDOWS` over `src/farmbench`.
- Reads of `dispatcher.ts`, `dry-run.ts`, `registry.ts`, `registry-types.ts`, `clock.ts`.

## Evidence summary

| Claim | Class |
|---|---|
| Real mutations blocked at Night | source-verified |
| Reads survive Night | source-verified |
| Dry-run blocked at Night | source-verified |
| Mutating tools listed at Night | source-verified |
| Batch/alias bypass absent | source-verified |

## Fixed setup

Seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days.
