# Stage 5 — Guard invocation

Confirm `assertSafeInteger` is the live guard used before values are stored.

## Evidence matrix

| Module | Calls `assertSafeInteger` | Evidence |
| --- | --- | --- |
| `core/units.ts` | Yes | `191,195,204-205` |
| `core/money.ts` | Yes (own helpers) | `18,50-52,87-90,106,112,165` |
| `engine/ledger.ts` | Yes | `198-199` |
| `engine/state/nav.ts` | Yes | `34,55-58` |
| `engine/financial-report.ts` | Yes | `186,199,201,215` |
| Inventory write sites | No direct call found | grep over `src/farmbench` |
| Most money write sites | No direct call found | rely on the hub |

## Per-stage trace

- **Tool/schema:** N/A.
- **Registration/availability:** exported from `public/core.ts:76-77`.
- **Handler:** N/A.
- **Engine mutation:** N/A.
- **Scheduler/Night caller:** N/A.
- **Persisted state/invariants:** the hub is the backstop.
- **Observation/alert:** `RangeError('<name> must be a safe integer')`.
- **Ledger/NAV:** guarded at the listed sites.
- **Source symbol:** `src/farmbench/core/money.ts#assertSafeInteger`.
- **Evidence class:** source-verified (grep).

## What works

The guard is real, shared and used by units, ledger totals, NAV and financial
reports.

## What is broken or missing

It is not invoked at every quantity/money write; most writes rely on the hub
sweep at the end of the tool call (F-SI-01/F-SI-02).

## How to fix

See F-SI-01.
