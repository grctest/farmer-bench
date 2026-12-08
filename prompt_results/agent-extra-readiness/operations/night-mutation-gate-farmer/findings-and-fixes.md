# Findings and fixes: night mutation gate

Ranked by severity. All findings are source-verified; runtime is **not re-probed** (no
dispatcher probe authorized).

## F02-1 (Medium, source-verified; scope corrected) Dry-run preview of a mutating tool is refused at Night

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
- Re-verified: the Night gate is still `src/farmbench/runner/dispatcher.ts:1153-1173` and
  `invokeDryRun` is still `src/farmbench/tools/dry-run.ts:27-57` (source-verified).
  `lat.md/simulation.md#Phase clock` still says dry-run previews remain callable at Night.
- Scope correction: the same false refusal also happens inside a Reflection window.
  `availableToolsForSession` filters all non-read-only tools out of the reflection menu
  (`dispatcher.ts:512-529`) and the availability guard rejects the call (`dispatcher.ts:1208-1237`),
  so a `dry_run` of a mutating tool is unreachable there too. The Night-only statement was
  incomplete.
- Fix assessment: Valid for Night, needs improvement overall. `!previewOnly` on the Night gate
  does not help in reflection (that rejection is the availability filter, not the Night gate), and
  a tool declared `M/A/E` is still rejected at `dispatcher.ts:1089-1103` regardless of `dry_run`.
  Add the preview carve-out to both the Night gate and the reflection filter in
  `availableToolsForSession`.
- Extended negative regression: in reflection, a mutating tool without `dry_run` is still
  rejected; at Night, a dry-run on a tool outside `DRY_RUN_DOMAINS` is still
  `VALIDATION_ERROR` (`dispatcher.ts:1119-1136`).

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
- Re-verified: `src/farmbench/tools/registry.ts:730-732,747-771` still filter only by
  phase/state, and `availableTools` is stamped on every envelope at `dispatcher.ts:711`
  (source-verified).
- Fix assessment: Needs improvement. Put the filter in `availableToolsForSession`
  (`dispatcher.ts:512-529`), which knows the session phase and reflection state, not in
  `availableToolsForState`. Mirroring the Night gate's exemption list keeps `end_day`
  advertised at Night even though it is always rejected outside reflection
  (`dispatcher.ts:1329-1353`) - see NEW-01.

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
- Re-verified: the hint is still at `dispatcher.ts:1097` and the Night gate at `1153-1173`
  (source-verified).
- Correction: at Night, `advance_one_day` is rejected even earlier - `isToolAvailableInPhase`
  refuses it because its declared phase is `M/A/E` (`src/farmbench/tools/registry/labor.ts:840-851`;
  `src/farmbench/tools/registry-types.ts:152-163`; rejection at `dispatcher.ts:1089-1103`). So
  "not exempt from the Night gate" is inaccurate.
- Fix assessment: The hint fix (emit `end_phase` at Night) is valid; the alternative "exempt
  `advance_one_day` in the Night gate" is the wrong target - it would still be refused by the
  phase check. Note the doc guarantee that phase-advance tools remain callable at Night is
  satisfied only by `end_phase`; `end_day` is rejected outside reflection.

## Checked and clear

- Batch bypass: each atomic call re-enters `invokeToolCore` (`dispatcher.ts:1708-1716`); no bypass.
- Alias bypass: gate runs on the resolved tool before argument normalization
  (`dispatcher.ts:1059,1272`); no bypass.
- Read survival: read-only tools are exempt (`dispatcher.ts:1105,1157`).

## New findings (enhancement pass)

## NEW-01 - `end_day` is advertised at Night but is always rejected outside reflection (Low)

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/tools/registry.ts#availableToolsForState` (747-771);
  `src/farmbench/tools/registry/clock.ts:110-124` (`end_day`, phase `*`);
  `src/farmbench/runner/dispatcher.ts:1329-1353` (`NOT_IN_REFLECTION`).
- **Live-caller chain:** envelope `availableTools` (`dispatcher.ts:711`) ->
  `availableTools(session)` (`1612-1636`) -> `availableToolsForSession` (`512-529`) ->
  `availableToolsForState` -> `toolsForPhase('night')`, which includes `end_day` because its
  phase is `*`.
- **Why:** Outside a reflection window every `end_day` call returns `NOT_IN_REFLECTION`, and the
  rejection payload names `enablingTool: 'advance_one_day'`, which is itself unavailable at
  Night. The agent is shown a tool that cannot succeed and is pointed at a second unavailable
  tool.
- **Exact fix:** In `availableToolsForSession`, hide `end_day` (and `reflect`) unless
  `session.reflectionPhase` is true; in the `NOT_IN_REFLECTION` payload, name `end_phase` when
  the clock is at Night.
- **Positive regression scenario:** At Night outside reflection the tool list omits `end_day`;
  inside a reflection window it includes it and `end_day` succeeds.
- **Negative regression scenario:** Morning/afternoon/evening lists and the reflection list are
  otherwise unchanged.

## Enhancement pass summary

- F02-1: Corrected - confirmed at Night but the scope also covers Reflection; fix extended.
- F02-2: Confirmed (fix location and exemption list improved).
- F02-3: Confirmed (rejection owner corrected from the Night gate to the phase check).
- NEW-01: New Low - `end_day` advertised where it cannot succeed.
- Counts: 2 confirmed / 1 corrected / 0 invalidated / 1 new.
