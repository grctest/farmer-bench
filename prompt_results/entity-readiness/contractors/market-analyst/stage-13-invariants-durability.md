# Stage 13 - Invariants, guard paths and 365-day durability

Verdict: **Functional.** Advice state is bounded and persisted, guard paths fail closed, and the invariant hub covers it.

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Pending requests bounded | `MAX_PENDING_ADVICE = 24` |
| Delivered signals bounded | `MAX_DELIVERED_ADVICE_SIGNALS = 24` |
| Invariants validate the info state | general state checks in the invariant hub; info state types |
| Stale/wrong-phase/duplicate paths fail safely | refusals before mutation |
| Insufficient-cash path fails safely | fee ledger gate |
| No money mint | fee debit; multiplier bounded and price-based |
| State survives ticks and the year boundary | infoNetwork persisted; dates absolute |
| 365-day run reaches terminal state | not run | not re-probed |

## Trace

`runTick` -> Night delivery -> invariant gate -> snapshot.

## Notes

- The delivered signal's expiry is absolute (year/day), so a year boundary does not resurrect stale advice.
