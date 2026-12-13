# Stage 7 - Action and settlement

Does an agent acting under any fidelity settle against the same underlying state?

## Contract

Fidelity is a view property: the same seed and tool call must mutate the same
state under `full`, `noisy`, `delayed` and `missing`.

## What the source shows (verified)

- The level lives on the session, resolved once from run config
  (`src/farmbench/runner/dispatcher.ts:480-483`), and is never written into
  `FarmState`.
- Tool dispatch runs the handler against `session.run.state`; the projection is
  applied afterwards by `observationWithSessionContext`
  (`src/farmbench/runner/dispatcher-transcript.ts:66-100`) and only when
  `isReadOnlyTool(tool)` is true (`:64-72`). Mutation handlers are untouched by
  the level.
- The idempotency key is derived from tool name and args
  (`dispatcher.ts:930-931`), not from the observability level, so replays under
  a different view share the same mutation identity.
- The transforms are pure copies (`observability.ts:185-468`) and never post a
  ledger entry or modify state.

## Notes

- **FL-08 (Info)** - because only read-only results are projected, a mutation
  result that echoes state (for example a scouting readout) is shown at full
  fidelity under any level. This matches the documented "applied only to reads"
  policy but means the level is not a guarantee for action outputs.

## Verdict

**Settlement is identical across levels; only read views differ.**
