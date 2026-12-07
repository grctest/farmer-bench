# Stage 7 — Hub assertion

Confirm `assertStateInvariants` actually invokes the ledger balance check on
each posting, not just on demand.

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Hub calls `assertLedger` | Yes | `invariants.ts:160` |
| `assertLedger` checks global balance | Yes | `1130` → `assertLedgerBalanced` |
| Checks cash equality | Yes | `1131-1133` |
| Checks term loans | Yes | `1158-1166` |
| Checks posting id uniqueness/sequence | Yes | `1134-1157` |
| Invoked on each tool commit | Yes | `dispatcher.ts:1520` |
| Invoked at Night | Yes | `facade.ts:337` |
| Summary tier also checks cash | Yes, when enabled | `invariants.ts:205-215` |

## Per-stage trace

- **Tool/schema:** all mutating tools.
- **Registration/availability:** always.
- **Handler:** any posting handler.
- **Engine mutation:** ledger + finance.
- **Scheduler/Night caller:** Night settlement.
- **Persisted state/invariants:** snapshot reads also run the hub.
- **Observation/alert:** `TypeError('ledger cash must equal the finance cash balance')`.
- **Ledger/NAV:** this stage.
- **Source symbol:** `src/farmbench/engine/state/invariants.ts#assertLedger`.
- **Evidence class:** source-verified.

## What works

The equality check is part of the single hub entry point, so every boundary that
runs the hub checks cash. It is not on-demand only.

## What is broken or missing

The hub's ledger reconciliation stops at cash and term loans; receivables,
accounts payable, operating loan and margin are not reconciled (F-LC-01).

## How to fix

See F-LC-01.
