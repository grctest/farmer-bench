# Stage 6 — Unbalanced probe

Is an unbalanced posting rejected or silently accepted?

**What works (`source-verified`).** `postLedgerEntry` computes the sum of debits and credits for the new posting and throws when they differ before mutating state (`ledger.ts:164-168`); unknown accounts, non-positive amounts and repeated accounts are also rejected (`:147-168,398-417`). The prompt's "unbalanced posting accepted" suspicion is false.

**Residual (`source-verified`).** No per-invoke dispatcher probe was run (`bun` unavailable; Node 26 only), so this stage is `source-verified`/`committed-artifact` via `tests/unit/engine/ledger.test.ts` rather than `runtime-probed`.

**Fix.** None on the normal path; see F4 for the unbalanced-base caveat.
