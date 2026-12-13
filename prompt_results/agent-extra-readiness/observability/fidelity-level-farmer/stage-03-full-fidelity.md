# Stage 3 - Full fidelity

Does the full view match raw `buildObservation` exactly?

## Contract

`lat.md/providers.md#Fidelity and perturbation`: "`full` returns the input
untouched".

## What the source shows (verified)

- `applyObservability`: `if (level === 'full') return observation;`
  (`src/farmbench/runner/observability.ts:189-190`) - the same reference, not a
  copy.
- `applyAgentObservability`: `if (level === 'full') return value;` (`:352-353`).
- Prompt path: `applyObservability(rawObservation, { level: observability,
  seed })` at `src/farmbench/providers/prompt.ts:532`; with `full` the raw
  observation is passed through.
- Dispatcher path: `observationWithSessionContext`
  (`src/farmbench/runner/dispatcher-transcript.ts:66-100`) calls the transforms
  with `session.observability`; `full` is identity for `get_observation` and for
  every other read tool.
- `playBriefing` skips projection entirely when `options.observability` is
  undefined (`src/farmbench/runner/play.ts:178-186`).

## Note

- **FL-09 (Info)** - because `full` returns the input untouched, it carries no
  `observability: { level, reportKey }` metadata, so a full-fidelity result
  cannot be grouped by fidelity through the report key. That is a consequence
  of the documented identity, not a contract violation.

## Verdict

**Exact identity verified.**
