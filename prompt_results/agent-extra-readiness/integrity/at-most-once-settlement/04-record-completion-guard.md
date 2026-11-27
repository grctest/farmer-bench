# Stage 4 — Record-completion guard

## Question

Is the `note:'credits settled'` marker written before any early-return that could let the second path re-pay?

## Evidence

- **Source-verified:** explicit tool returns `ALREADY_SETTLED` at `:1613-1615` *before* computing/posting and sets the marker at `:1651` in the same returned state. `advanceFinancialLifecycles` checks the marker at `:249` before payment and returns the marker in the expired record at `:289-293`. `expireEcosystemRecordsForState` checks at `:495`, posts at `:503-515`, and returns the marker at `:529`. In all three, the guard precedes the posting and the marker is in the same state update.
- **Runtime-probed:** explicit-first → Night sweep: `nightCashDelta:0`, `nightPostingDelta:0`, final `status:'expired'`, `note:'credits settled'`. Night-first → explicit tool: `NOT_VERIFIED` and second sweep/lifecycle `0` cash delta.

## Verdict

**Works.** No double payment in either order. Finding F1 concerns duplication of this guard, not its absence.
