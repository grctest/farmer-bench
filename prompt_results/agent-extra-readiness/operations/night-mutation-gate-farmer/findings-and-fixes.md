# Findings and fixes: night mutation gate

Ranked by severity. All findings are source-verified; runtime is **not re-probed** (no
dispatcher probe authorized).

## F02-1 (Medium, source-verified) Dry-run preview of a mutating tool is refused at Night

- File/symbol: `src/farmbench/runner/dispatcher.ts#invokeToolCore` night gate
  (`dispatcher.ts:1153-1173`); preview owner `src/farmbench/tools/dry-run.ts#invokeDryRun`
  (`dry-run.ts:27-57`).
- Why: the Night gate rejects any non-read-only tool, and a `dry_run: true` call to a mutating
  tool is still classified non-read-only (`isReadOnlyTool`, `registry-types.ts:128-131`).
  `invokeDryRun` runs on a `structuredClone` and returns the original state, so it is safe at
  Night, and `lat.md/simulation.md` documents that dry-run previews remain callable. Today the
  preview is unreachable at Night.
- Exact fix: compute `const previewOnly = asRecord(args)['dry_run'] === true;` before the gate
  and add `&& !previewOnly` to the Night rejection condition (or fold `previewOnly` into
  `rejectionRead`). The earlier `toolAcceptsDryRun` check (`dispatcher.ts:1119-1136`) already
  guarantees only allowlisted tools reach this point.
- Positive regression: at Night, `sell_grain` (dry-run domain) with `dry_run: true` returns a
  preview envelope and `stateHash` is unchanged.
- Negative regression: at Night, the same tool without `dry_run` is still `PHASE_NOT_ALLOWED`;
  a dry-run on a tool that does not accept `dry_run` is still `VALIDATION_ERROR`.

## F02-2 (Medium, source-verified) Mutating tools are advertised as available at Night

- File/symbol: `src/farmbench/tools/registry.ts#availableToolsForState`
  (`registry.ts:747-771`) via `toolsForPhase` (`registry.ts:730-732`); envelope
  `availableTools` at `dispatcher.ts:711` and `dispatcher.ts:1612-1636`.
- Why: availability filters only by declared phase and state predicates. Most mutating tools are
  declared `phase: '*'` (e.g. `src/farmbench/tools/registry/scheduler.ts:195`,
  `field-work.ts:276`), so during Night the agent sees them as available even though
  `invokeToolCore` will reject each with `PHASE_NOT_ALLOWED`. The agent's action menu
  contradicts the gate.
- Exact fix: in `availableToolsForSession` (or `availableToolsForState` when
  `!isInteractivePhase(phase)`), exclude tools that are not read-only and are not
  `end_phase`/`end_day`/`advance_one_day`, mirroring the Night gate.
- Positive regression: at Night, `get_observation` and `end_phase` appear; `plant_field`
  does not.
- Negative regression: during Morning the full interactive list is unchanged.

## F02-3 (Medium, source-verified) Night recovery hint points at `advance_one_day`, which Night rejects

- File/symbol: `src/farmbench/runner/dispatcher.ts:1097` (hint) vs `dispatcher.ts:1153-1173`
  (gate).
- Why: a phase-limited tool called out of phase is told to use `advance_one_day`, but at Night
  `advance_one_day` is not exempt from the gate and is rejected. `end_phase` is the usable exit.
- Exact fix: when `clockPhase === 'night'`, emit `enablingTool: 'end_phase'`; or exempt
  `advance_one_day` in the Night gate.
- Positive regression: at Night, calling a morning-only tool names `end_phase`, and `end_phase`
  then succeeds.
- Negative regression: during Morning the hint remains `advance_one_day` and that tool works.

## Checked and clear

- Batch bypass: each atomic call re-enters `invokeToolCore` (`dispatcher.ts:1708-1716`); no bypass.
- Alias bypass: gate runs on the resolved tool before argument normalization
  (`dispatcher.ts:1059,1272`); no bypass.
- Read survival: read-only tools are exempt (`dispatcher.ts:1105,1157`).
