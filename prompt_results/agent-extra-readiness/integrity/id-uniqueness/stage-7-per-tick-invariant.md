# Stage 7 — Per-tick invariant

Call `assertStateInvariants` at each validated tick and record any duplicate-id
failure.

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Hub runs at validated tick | Yes | `tick.ts:116-118`; `facade.ts:333-338` |
| Hub runs at tool commit | Yes | `dispatcher.ts:1520` |
| Duplicate id throws | Yes | `assertUnique` `invariants.ts:1404-1408` |
| Error observable to agent | Yes | `dispatcher.ts:1521-1534` |
| Runtime per-tick duplicate record | **Not produced** | no probe authorized |

## Per-stage trace

- **Tool/schema:** N/A.
- **Registration/availability:** N/A.
- **Handler:** N/A.
- **Engine mutation:** any.
- **Scheduler/Night caller:** Night hub.
- **Persisted state/invariants:** this stage.
- **Observation/alert:** `TypeError('state contains duplicate <label> IDs')`.
- **Ledger/NAV:** posting ids in `assertLedger`.
- **Source symbol:** `invariants.ts#assertStateInvariants`.
- **Evidence class:** source-verified.

## What works

A duplicate in a core collection aborts the commit with an observable error, so
recycled ids cannot silently persist in the swept collections.

## What is broken or missing

Duplicates in extended collections are not detected by this hub (F-ID-01).

## How to fix

See F-ID-01.
