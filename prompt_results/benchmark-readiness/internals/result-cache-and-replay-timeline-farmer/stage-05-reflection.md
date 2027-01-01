# Stage 05 — Reflection

## Promise

`rememberReflectionResolution`, `phaseRoundKey` and `phaseRoundsUsed` avoid re-resolving reflections.

## Observed

`src/farmbench/runner/phase-advance.ts`:
- `rememberReflectionResolution` stores `{yearIndex, day}` only when both reflection fields are non-null.
- `phaseRoundKey` formats `"<year>:<day>:<phase>"`.
- `phaseRoundsUsed` reads `session.roundsByPhase` for that key and defaults to 0.

Probe:
```
phaseRoundKey 0:1:morning roundsUsed 2
```
`advanceInteractivePhase` sets `reflectionDay`/`reflectionYearIndex` only when requested/eligible and clears them otherwise; it also clears eligibility flags after entering.

## Verdict

**Works.** Round keys are deterministic and reflection resolution is stored per session/day.

## Fix

None.
