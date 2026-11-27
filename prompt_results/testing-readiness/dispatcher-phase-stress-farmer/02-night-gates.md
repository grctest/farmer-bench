# 02 — Night mutation gates

**Result: HELD. Evidence label: source-verified** (no runtime probe).

## Design intent

Prompt expectation: mutating calls at Night rejected with `PHASE_NOT_ALLOWED`; read-only reads, dry-run previews and phase-advance tools remain callable.

## Observed implementation

- `src/farmbench/runner/dispatcher.ts:1000-1014` — `isToolAvailableInPhase(tool, phase)` failure returns `PHASE_NOT_ALLOWED` with `declaredPhase` and `enablingTool: 'advance_one_day'`.
- `src/farmbench/runner/dispatcher.ts:1064-1084` — second gate: when `!isInteractivePhase(clockPhase)` and the call is not read-only and not `end_phase`/`end_day`, return `PHASE_NOT_ALLOWED` with `reason: 'night is non-interactive; commit actions before end_phase'`. `rejectionRead = isReadOnlyTool(tool)` at `:1016`.
- `src/farmbench/runner/dispatcher.ts:1030-1047` — dry-run previews remain accepted at night only for tools with `acceptsDryRun`; rejected previews are marked `readOnly`.
- `src/farmbench/tools/dry-run.ts:27-57` — `invokeDryRun` clones state/args and returns the original state (preview cannot mutate night state).

## Assessment

Night gates hold at two independent layers, with an explicit enabling tool. No finding specific to this area.
