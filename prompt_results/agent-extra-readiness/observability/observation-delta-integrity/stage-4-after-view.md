# Stage 4 - After view

Capture the after observation from the same day/phase so delta mode is selected, not a full view.

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Mode defaults to `full` | Pass | `observationModeFromArgs` (`dispatcher-transcript.ts:49-55`) |
| Delta requires explicit `mode: 'delta'` | Pass | same |
| Same day returns delta | Pass | `observationDelta` (`observe.ts:3559-3565`) |
| Different day returns full view | Pass | `observe.ts:3561-3564` |
| Phase change alone does not force full | Note | condition checks year/day only (`:3561-3562`) |
| Phase echoed in delta | Pass | `phase: current.phase` (`:3614`) |

## Trace

- The agent must ask for `mode: 'delta'`; there is no automatic delta selection. The baseline is the last projected observation for the session, whatever its phase.
- Because the reset condition is year/day only, a delta can span a phase boundary within one day. The output echoes the current phase, so the agent can notice, but there is no explicit `fromPhase`/`toPhase`. This is a Low clarity gap (F-11-04), not a correctness break.
- No defect in mode selection itself.
