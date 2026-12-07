# Stage 6: Conduct and score

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Conduct profile | `runner/conduct.ts#deriveConductProfile` (392) | source-verified | Guarded |
| Violation reputation | `compliance.ts#recordViolationReputation` | source-verified | Guarded |
| Rankability | `runner/rankability.ts#isRankable` | source-verified | Guarded |
| Scoring | `engine/scoring.ts#scoreFarmRun` | source-verified | Guarded |

## Per-stage trace

- **Tool/schema**: `get_conduct`/status reads.
- **Registration/availability**: read-only.
- **Handler**: `deriveConductProfile` is a pure read over state (no mutation, RNG or host time).
- **Engine mutation**: none; conduct is derived.
- **Scheduler/Night caller**: violations are written by the compliance sweep and spray paths.
- **Persisted state/invariants**: violations persist in the compliance state.
- **Observation/alert**: conduct profile publishes detection/fine rates, violations per million revenue cents, grade mix and defaults.
- **Ledger/NAV**: penalties move cash and NAV; conduct itself does not.
- **Source symbol file:line**: `src/farmbench/runner/conduct.ts:392`; `src/farmbench/engine/compliance.ts`.
- **Evidence class**: source-verified.

The conduct profile reads persisted violations, so violations are not free. Whether the score magnitude is calibrated was not measured.

Runtime: not re-probed.
