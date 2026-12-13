# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Functional.** Advice and subscription state are bounded, persisted and validated; guard paths fail closed.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Advice reads bounded | `activeAdviceReads`; `MAX_PENDING_ADVICE = 24` | source-verified |
| Delivered signals bounded | `MAX_DELIVERED_ADVICE_SIGNALS = 24` | source-verified |
| Subscriptions carry absolute expiry | `expiresYearIndex`/`expiresDay` (`info-subscriptions.ts`) | source-verified |
| Invariants cover the state | invariant hub checks general state; info records are typed | source-verified |
| Stale/duplicate/insufficient-cash/wrong-phase paths fail safely | refusals before mutation | source-verified |
| No money mint | fee debit; no cash credit in the advice path | source-verified |
| State survives ticks and the year boundary | infoNetwork and subscription records persist | source-verified |
| 365-day run reaches terminal state | not run | not re-probed |

## Trace

`runTick` -> advice delivery -> invariant gate -> snapshot.

## Notes

- Expiry is absolute, so a year boundary cannot revive a stale forecast.
