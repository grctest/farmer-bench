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

## Enhancement pass

- Re-verified against current source: the Night gate (`src/farmbench/runner/dispatcher.ts:1153-1173`),
  read-only classification (`src/farmbench/tools/registry-types.ts:128-131`), dry-run admission
  (`dispatcher.ts:1119-1136`), phase availability (`dispatcher.ts:1089-1103`;
  `registry-types.ts:152-163`), availability envelope (`dispatcher.ts:711,1612-1636`;
  `src/farmbench/tools/registry.ts:730-732,747-771`), batch re-entry (`dispatcher.ts:1708-1716`),
  alias normalization (`dispatcher.ts:1272`) and `invokeDryRun` (`src/farmbench/tools/dry-run.ts:27-57`).
- Corrected: F02-1 scope now includes Reflection (`dispatcher.ts:512-529,1208-1237`); F02-3's
  rejection is the phase check, not the Night gate (`src/farmbench/tools/registry/labor.ts:840-851`).
- New: NEW-01 - `end_day` is advertised at Night but rejected outside reflection
  (`dispatcher.ts:1329-1353`), pointing at unavailable `advance_one_day`.
- Could not be re-verified: Night behaviour over a fixed-seed 365-day run - no dispatcher probe
  authorized; runtime not re-probed.
- Queries: `advance_one_day`, `isToolAvailableInPhase`, `availableToolsForState`, `isReadOnlyTool`,
  `PHASE_NOT_ALLOWED`, `end_day`.
- Evidence classes: source-verified for all enhanced claims; runtime-probed none; committed-artifact
  none; historical none.

## Fixed setup

Seed 42, ruleset `realism_v1`, opening scenario "standard diversified farm", horizon 365 days.
