# Stage 8 — Failure modes and recovery — option position

Verdict: **Partial**. Insufficient cash, unknown contract, invalid side and engine-close-only settlement fail specifically; a fractional quantity maps to a harness fault rather than a validation error. Evidence: source-verified.

## Evidence matrix

| Failure | Evidence class | Source symbol | Status |
|---|---|---|---|
| Insufficient cash | source-verified | `advanced-systems.ts:762-768` | specific, non-destructive |
| Unknown contract / invalid side | source-verified | `advanced-systems.ts:695-701` | specific |
| Fractional quantity -> TypeError -> HARNESS_ERROR | source-verified | `options.ts#requirePositiveQuantity:553-557`, `ledger.ts#validateEntries` | reproduces OP-03 |
| Caller mark/exercise ignored | source-verified | settlement handler | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `open_option`, `settle_option` |
| Exact schema | `numberArg` does not enforce integer (`registry-types.ts:401-408`) |
| Registration / availability | options domain |
| Handler | catch around `openOptionPosition` only; premium/ledger outside try |
| Engine mutation | rejected opens return state unchanged |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | integer-cent ledger validation |
| Observation / alert | validation codes |
| Ledger / NAV settlement | no post on validation rejection |
| Exact source symbols | `requirePositiveQuantity`, `numberArg`, `validateEntries` |
| Evidence class | source-verified |

## Findings raised here
OP-03 (Medium, source-verified, open): require a positive safe integer in `requirePositiveQuantity` and throw a validation error.
