# 4. Scratchpad lifecycle

## Scope

Does the scratchpad clear only at the correct day boundary and get snapshotted
when stamped, and does `update_memory` alone not count as reflection?

Contract: `lat.md/agent-memory.md#Scratchpad lifecycle` and
`lat.md/runner-internals.md#Phase control and reflection`.

## What the contract says

- `clearScratchpad` blanks the scratchpad and, when given an archive stamp,
  appends a `notes`/`scratchpad` archive entry with reason `deleted`
  (`src/farmbench/engine/memory.ts#clearScratchpad`).
- Its caller `clearRunScratchpad` runs inside `advanceSessionPhase` only after
  the day actually changes and the phase closes without reflection
  (`src/farmbench/runner/phase-advance.ts#clearRunScratchpad`,
  `src/farmbench/runner/phase-advance.ts#advanceSessionPhase`).
- `update_memory` is excluded from `recordReflectionActivity`; the dispatcher
  routes it to `recordMemoryWriteActivity`, which only marks reflection when
  `memoryWriteCountsAsReflection` is enabled (default `false`)
  (`src/farmbench/runner/reflection.ts#recordReflectionActivity`,
  `src/farmbench/runner/reflection.ts#recordMemoryWriteActivity`,
  `src/farmbench/runner/dispatcher.ts` around the `update_memory` branch).

## What actually happens (seed 1)

`probes/probe-03-scratchpad-lifecycle.seed1.ts` derives a seed-1 run with a
seeded scratchpad:

| Step | Observed |
|---|---|
| `end_phase` morning → afternoon | scratchpad retained; same day |
| `update_memory {section:'plans', value:'note'}` | `reflectionEligible` stays `false` (not counted) |
| `advance_one_day` (day 1 → day 2) | scratchpad `""`; archive entry `{section:'notes', entryId:'scratchpad', value:'scratch-day-1', reason:'deleted', archivedAt:{yearIndex:0, day:2}}` |
| `end_phase` evening → morning with reflection eligible | scratchpad retained; `reflectionPhase: true` on day 2 |
| `end_day` (closing the reflection window) | scratchpad `""`; archive entry archived with `reason:'deleted'` |
| `end_day` at morning (no reflection window) | `NOT_IN_REFLECTION` — no state change |

Within-day phases never clear the scratchpad, and the day close clears and
archives it exactly once with a `deleted` stamp. `update_memory` alone does not
count as reflection.

## Gaps for an agent

1. **Scratchpad writes are unreachable.** `update_memory { scratchpad: 'x' }`
   fails with `VALIDATION_ERROR` (`must NOT have additional properties`) because
   `scratchpad` is missing from the mutating-tool validation vocabulary and from
   the generated `update_memory` schema (`probe-01`). An agent can therefore
   never create the scratchpad it is supposed to clear.
2. **Documented trigger mismatch.** `lat.md/agent-memory.md#Scratchpad lifecycle`
   names "an `end_day` trigger" as a clear path and the code comment in
   `advanceSessionPhase` still accepts `triggerTool: 'end_day'`. In the shipped
   dispatcher, however, `end_day` outside reflection is rejected with
   `NOT_IN_REFLECTION` ("end_day only closes the reflection window"); the real
   day advance is `advance_one_day` (`probe-03`). The clear still happens, but
   via `advance_one_day`/reflection close.
3. **Stamp uses the new day.** `clearRunScratchpad` reads
   `run.state.clock` from the *advanced* run, so a note written and cleared on
   day 1 is archived with `archivedAt.day = 2` (`probe-03`). The archive stamp
   therefore records when clearing happened, not when the note was live.

## Status

- Evidence: `source-verified` + `dispatcher-probed` (`probe-01`, `probe-03`).
- Outcome: **Engine lifecycle correct; agent cannot use it** — the clear and
  snapshot logic is right, but the scratchpad write path is rejected and the
  documented `end_day` trigger is reflection-only.
- Fix: see F2 (expose scratchpad/deleteSection/confirm_delete) and F4/F5 in
  [findings-and-fixes.md](findings-and-fixes.md).
