# Stage 5 - Observable and recoverable

**Gate:** observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Post once | transfer id is the idempotency key (`community.ts:265`) | source-verified |
| Invariant | `assertFoodBankIntake` | source-verified |

## Trace

- Symbols: `deriveDonationTransferId`
- Class: source-verified

## Assessment

Pass.
