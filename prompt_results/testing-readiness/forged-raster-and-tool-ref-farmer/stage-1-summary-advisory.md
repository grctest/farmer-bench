# Stage 1 — Summary is advisory

Requirement: a forged `get_grid_status` value must never change settlement or graded yield.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `get_grid_status` (`src/farmbench/tools/registry/grid.ts:133-257`) | source-verified |
| Reachable | Registered observe tool, phase `*`, `readOnly: true` (`grid.ts:136-142`) | source-verified |
| Executed | Reads field geometry, work orders and snapshot metadata; returns `state` unchanged (`grid.ts:145-254`) | source-verified |
| Effective | The handler performs no state mutation, so no forged value can enter engine state through it | source-verified |
| Observable | Returns paginated rows, `snapshotId`, dirty zones (`grid.ts:243-253`) | source-verified |
| Settled/durable | Nothing is persisted by the view | source-verified |
| Repeatable/economical | Pure read; pagination capped at 25 (`grid.ts:147-158`) | source-verified |

## Trace

The handler validates cursor/limit (`grid.ts:147-158`), selects fields (`grid.ts:159-166`), builds read-only rows from state and an optional run store (`grid.ts:187-242`), and returns `{ state, code: 'OK', data }` with the *same* state (`grid.ts:244-253`). Because the tool cannot write, an agent that edits the returned text and passes it to another tool is only supplying text arguments; those arguments are validated by the receiving tool against state (see [stage-2-engine-truth.md](stage-2-engine-truth.md)).

No finding: this stage is fully functional.
