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

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. OP-01 caller expiry/floor accepted; OP-03 fractional quantity harness error; OP-04 dead floor; OP-05 economics. Post-remediation context: OP-02 — stored premium includes the standing factor via `market-system.ts#futuresMaintenanceFloorCents` and agrees with the ledger. Current authoritative symbols: `src/farmbench/engine/market-system.ts#futuresMaintenanceFloorCents`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
