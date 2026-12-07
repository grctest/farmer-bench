# Stage 5 — Session recovery after rejection

Tactic: force a rejection mid-delivery and check for a half-applied mutation.

## Evidence matrix

| Field | Value |
|---|---|
| Post-call invariant | `assertStateInvariants(nextState)` (`dispatcher.ts:1520`) |
| On failure | `rejectedToolEnvelope(..., 'VALIDATION_ERROR', { reason: 'INVARIANT_VIOLATION' })` and the mutation is **not** committed (`dispatcher.ts:1521-1534`) |
| Ledger balance | `assertLedgerBalanced` (`ledger.ts:377`) called inside invariants (`invariants.ts:1130`) and on posting (`ledger.ts:255`) |
| Handler throw | Caught and classified (`tool-codes.ts:942-955`) without state return |
| Source symbol | `dispatcher.ts#invokeToolCore`, `state/invariants.ts#assertStateInvariants` |
| Evidence class | source-verified |

## Per-gate trace

- **Effective:** a handler that returns an invalid state is rejected and the
  session keeps the previous state (`nextRun` is only built after the check).
- **Recoverable:** the rejection is a normal tool envelope; the session remains
  usable and the agent can retry.
- **No half-apply:** because the whole `nextState` is validated before commit and
  handlers return a new state object, a rejected call cannot leave a partial write.

## Conclusion

Rejected calls leave no half-applied mutation. Fully functional; no finding.
