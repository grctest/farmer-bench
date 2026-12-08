# Stage 7 — Feedback

Once an obligation is discharged, does the deadline slice update?

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | deadlines recomputed each round from state |
| Reachable | Pass | `buildObservation` per round |
| Executed | Not re-probed | — |
| Effective | Pass (source) | deadlines are recomputed from state each round; `state.scheduled` rows are removed at settlement |
| Observable/recoverable | Pass | observation rebuilt from settled state, cached by state identity (runner-internals.md:87-93) |
| Settled/durable | Pass | ledger postings persist |
| Repeatable/economical | Pass | memoized per state |

- Because `Observation` is a pure projection of settled state and the cache is keyed by state object identity (observe.ts `cachedObservation`, runner-internals.md:91-93), a settled scheduled item disappears on the next state object.
- Correction: `FarmCore.obligations` has no writer in current source (the standard scenario seeds `[]`, engine/scenario.ts:787), so "paid items are removed/advanced by Night settlement" holds for `state.scheduled`, not for `state.obligations` (see F05-1).
- Not re-probed: the exact removal semantics were not exercised in a live run.
- Source symbol: `src/farmbench/engine/observe.ts#cachedObservation`.
- Evidence class: source-verified (projection), runtime not probed.
