# Stage 7 — Fail-fast enforcement

Does a violated invariant abort the commit and produce an observable error
rather than a logged notice?

## Evidence matrix

| Check | Result | Evidence |
| --- | --- | --- |
| Assertions throw | Yes | `throw new TypeError(...)` throughout `invariants.ts` |
| Tool commit aborts on throw | Yes | `dispatcher.ts:1518-1535` returns rejected envelope |
| Error is agent-observable | Yes | `VALIDATION_ERROR`, reason `INVARIANT_VIOLATION`, message |
| Tick path propagates | Yes | `runTick` does not catch (`tick.ts:116-119`) |
| Persisted read wraps as data error | Yes | `snapshot-storage.ts:343-348` |
| Error swallowed anywhere | Not found | No `catch` around the hub in the traced call sites |

## Per-stage trace

- **Tool/schema:** any mutating tool.
- **Registration/availability:** all.
- **Handler:** handler may return a mutated state; the hub decides validity.
- **Engine mutation:** the invalid `nextState` is discarded.
- **Scheduler/Night caller:** thrown error aborts the tick.
- **Persisted state/invariants:** fail-closed load.
- **Observation/alert:** rejected tool envelope or `PersistedDataError`.
- **Ledger/NAV:** an unbalanced posting throws in `postLedgerEntry` itself
  (`ledger.ts:177-181,255`) before the hub.
- **Source symbol:** `dispatcher.ts:1518-1535`;
  `engine/state/invariants.ts#assertStateInvariants`.
- **Evidence class:** source-verified.

## What works

Fail-fast is real: assertions are structural, throw typed errors, and the
dispatcher converts the throw into a retriable/rejected tool result instead of a
silent log. No advisory-only record was found in this path.

## What is broken or missing

Nothing material.

## How to fix

No fix required.
