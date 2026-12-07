# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that pre-expiry flagging protected decisions?

- Stage gate: Repeatable/economical + Observable
- Verdict: Not verifiable

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Alerts are deterministic functions of the clock and persisted dates | Pass | `imagery.ts:364-380`, `info-state.ts:268-292` are pure over state |
| A fixed-seed season was run | **Not run** | no dispatcher probe authorized; runtime not re-probed |
| Pre-expiry warning changed a decision in a season | **Not observed** | requires runtime |

## Trace

- Tool/schema: n/a.
- Registration/availability: n/a.
- Handler: n/a.
- Engine mutation: n/a.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: alert output is derived, not persisted.
- Observation/alert: `observe-views.ts:3406`.
- Ledger/NAV: n/a.
- Source symbol: `src/farmbench/engine/imagery.ts:364`
- Evidence class: source-verified for determinism; runtime-probed unavailable

## What works

Because alerts are pure functions of persisted dates and the clock, a replay with the same seed and the same orders must reproduce the same alerts. Source-level determinism is established.

## What is broken or missing for an AI agent

There is no committed artifact in this repo showing a season where a warning fired before expiry and the agent refreshed in time. That is an evidence gap, not a code defect.

## How to fix / verify later

With operator authorization, run the standard-diversified-farm scenario at seed 42 for 365 days, buy an imagery product, let it age to within 2 days of expiry, and confirm the observation contains the alert and that `apply_imagery_prescription` is refused after expiry but accepted after `order_imagery`. No such probe was run here.
