# Stage 5 - Partial coverage

Is a zone commit refused until its coverage is fully applied?

## What works

- `applyZoneCompletion` throws when `!isZoneComplete(order, zoneId)` (`src/farmbench/engine/scheduler/zone-commit.ts:72-74`), and `isZoneComplete` requires `zoneProgress >= 100` (`src/farmbench/engine/scheduler/work-orders.ts:1343-1346`).
- The only live caller passes zones from `newlyCompletedZones`, which are complete by construction (`scheduler/index.ts:1136-1137`; `work-orders.ts:1354-1365`), so partial zones never reach the effect.
- Partial progress persists correctly between passes: `doneRuns`/`zoneProgress` are recomputed from total progress and committed cells are not double-counted (`work-orders.ts:1191-1320`), so a pause at 60% resumes from 60% and the commit fires only at the boundary.

## What is broken or missing

- **`FB-06-03` (Low): the refusal is a `TypeError`.** `zone-commit.ts:72-74` throws `TypeError`, which `classifyToolError` maps to `HARNESS_ERROR` (`src/farmbench/tools/tool-codes.ts:944-958`) if it ever reached an agent tool path. It is currently unreachable (caller filters complete zones), so it is a latent misclassification rather than a live failure.
- There is no agent-facing tool that commits a single zone on demand; commits happen only inside the scheduler advance, so the agent cannot "retry a completion" through the public surface (the persona in the prompt assumes it can). That is a capability gap: the retry is internal.

## How to fix

- Throw `FarmBenchError`/`ToolInputError` with a domain code for an incomplete zone.
- If agent-driven retries are intended, expose a `commit_zone`-style tool with the same idempotent bit and a clear `ZONE_INCOMPLETE` rejection; otherwise document that zone commits are scheduler-internal.

## Evidence

- `src/farmbench/engine/scheduler/zone-commit.ts:72-74`; `src/farmbench/engine/scheduler/work-orders.ts:1191-1346`; `src/farmbench/engine/scheduler/index.ts:1136-1137`; `src/farmbench/tools/tool-codes.ts:944-958`.
- `lat.md/scheduler.md#Coverage encoding and zone commits`.
- Runtime: not re-probed.
