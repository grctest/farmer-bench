# Stage 7 — Fail-fast enforcement

## Question

Does a violated invariant abort the commit and produce an observable error rather than a logged notice?

## Intended contract

`lat.md/error-model.md`: invariant failures are surfaced as typed errors that block an invalid commit.

## Evidence

- **Runtime-probed:** direct `assertStateInvariants` throws `TypeError` for each injected violation (Stage 6); the invalid-state dispatcher probe threw on `end_phase` (`ledger cash must equal the finance cash balance`), i.e. the Night commit was aborted, not logged.
- **Source-verified:** `snapshot-storage.ts#parseSnapshotRow:337-345` wraps thrown errors as `PersistedDataError`; `dispatcher.ts#invokeToolCore:1000-1013,1220-1226` returns typed tool envelopes for rejects. But the *invalid tool commit itself* is neither rejected nor wrapped because the hub is absent there (F1) — an agent can observe `OK` on a state that will fail at Night.

## Verdict

**Fail-fast holds where the hub is called; the missing tool-commit call makes enforcement partial.** Finding F1/F3 in [findings-and-fixes.md](findings-and-fixes.md).
