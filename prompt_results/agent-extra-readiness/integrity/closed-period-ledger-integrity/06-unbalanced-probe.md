# Stage 6 — Unbalanced probe

**Design claim.** `tests/unit/engine/ledger.test.ts` and `tests/property/engine/ledger.test.ts` should be the harnesses for injecting an unbalanced posting and observing rejection.

**Source-verified behavior.**
- `src/farmbench/engine/ledger.ts#postLedgerEntry:164-168` throws `TypeError('ledger posting is not balanced: debits … != credits …')` when totals differ; `validateEntries` (`:398-417`) additionally rejects unknown accounts, repeated accounts and non-positive/non-safe-integer amounts.
- `tests/unit/engine/ledger.test.ts:56-82` source-specifies exactly these four rejections (unbalanced, unknown, repeated, zero amount) with `.toThrow(/not balanced/)`, `/unknown ledger account/`, `/repeats account/`, `/positive safe integer/`.
- `tests/property/engine/ledger.test.ts:68-98` generates up to 40 posting tuples and asserts `assertLedgerBalanced` after every accepted posting plus `assertReconciled` (`:45-64`) at the end; 80 runs.

**What works.** An unbalanced posting is rejected before any account total changes (the throw at `:164-168` precedes the `accounts.map` at `:170`). Balance is not advisory and cannot be toggled by a tool argument.

**What is broken/missing.** The check is per-posting at the choke point; it does not validate the *pre-existing* ledger's global balance. A caller constructing a malformed `LedgerState` directly (bypassing `createLedgerState`) could add a balanced posting on an unbalanced base. No runtime probe was executed, so the test outcomes are cited source specifications, not observed results.

**Fix.** Add `assertLedgerBalanced(ledger)` to `postLedgerEntry` in validation mode and a test that seeds an unbalanced base ledger and asserts rejection.

**Evidence class:** source-verified. No runtime probe run.
