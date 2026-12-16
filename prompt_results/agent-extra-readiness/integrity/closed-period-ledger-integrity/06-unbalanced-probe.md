# Stage 6 — Unbalanced probe

Question: inject an unbalanced posting; is it rejected or silently accepted?

## What works

- `validatePostingEntries` and `assertLedgerBalanced` throw on a posting whose entries do not sum to zero, so `postLedgerEntry` rejects it before any ledger is returned (`ledger.ts` lines 150–270, 438–500, 659–700) (source-verified).
- The unit/property suites named by the prompt (`tests/unit/engine/ledger.test.ts`, `tests/property/engine/ledger.test.ts`) are the committed harness for this (committed-artifact via `lat.md/tests/`).

## What is broken or missing

- The injected probe was not executed here: the Bun runtime is not installed in this environment.

## Evidence

- Source-verified: `ledger.ts`.
