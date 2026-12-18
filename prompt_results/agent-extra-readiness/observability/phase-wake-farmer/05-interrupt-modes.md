# Stage 5 - Interrupt modes

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.
**Contracts:** `lat.md/simulation.md#Sleep and multi-day advance` ("`interrupt` is `critical` unless explicitly `none`"), `lat.md/runner-internals.md#Phase control and reflection` (single-phase sleeps never consult wake alerts).

## What works

- `src/farmbench/runner/phase-controller.ts#parseSleepRequest` reads `wake_in_days` or `wakeInDays`; it returns `null` unless the value is a safe integer in `(1, 30]` (41-52). `interrupt` is `'none'` only for the exact string, otherwise `'critical'` (53-57).
- `src/farmbench/tools/registry/clock.ts` validates the same surface before preview: `wake_in_days` must be an integer 1-30 (38-50), `interrupt` must be `critical` or `none` (51-64). An invalid interrupt is rejected with `VALIDATION_ERROR`, so the parser's normalize-to-critical branch is never reached from a live tool call.
- `advanceSleepDays` gates both wake checks on `interrupt === 'critical'` (phase-advance.ts 293, 335). With `interrupt: 'none'` the loop always runs to `wakeInDays` mornings (or bankruptcy), and `wakeReason` is `completed`/`bankrupt`.
- Single-phase sleeps are unchanged: `wake_in_days` absent or `<= 1` makes `parseSleepRequest` return `null`, and the dispatcher falls through to `advanceInteractivePhase` (dispatcher.ts 1681-1691). No wake helper is consulted on that path.
- Immediate wake with a critical alert present leaves the run untouched (`simulatedDays: 0`), matching the tool preview's `wouldWakeNow`.

## What is broken or missing

- **F11 - `wake_in_days: 1` is accepted and previewed as a sleep but behaves as a single-phase advance.** The handler's 1-30 range and `parseSleepRequest`'s `(1, 30]` range disagree (clock.ts 38-50 vs phase-controller.ts 44-52). With `interrupt: critical` the preview still computes `wouldWakeNow: false` for `wakeInDays <= 1` (clock.ts 71-78), so the response is internally consistent but the word "sleep" is wrong.
- **F12 - `reflect: true` is silently discarded when `wake_in_days` is also present** (dispatcher.ts 1589-1597 then 1651-1680). There is no argument-conflict rejection.
- Note, not a finding: the parser normalizes an unknown `interrupt` to `critical`, but `end_phase`'s handler rejects unknown values first, and no other live caller passes unvalidated args. Defensive depth would still prefer a closed parser.

## Fixes

- Align the two ranges: either reject `wake_in_days: 1` in the handler or treat it as a one-day sleep in the parser.
- Reject `reflect: true` with `wake_in_days` (or define sleep-with-reflection semantics explicitly).
- Keep the two ranges as shared constants so they cannot drift.
