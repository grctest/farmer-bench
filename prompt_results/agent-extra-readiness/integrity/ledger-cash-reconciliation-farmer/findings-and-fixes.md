# Findings and fixes

Severity-ranked, all source-verified (no runtime probe was run).

## F1 — LOW: cash equality is a boundary check, not a posting-time check

- Where: `src/farmbench/engine/ledger.ts#postLedgerEntry` (lines 150–270) enforces balance and journal consistency but never sees `finance.cashCents`; equality is checked in `src/farmbench/engine/state/invariants.ts` `assertSummaryInvariants` (line ~212) and `assertLedger` (line ~1154).
- Why it matters: a handler that posts an entry and returns without recomputing cash is only caught at the next hub invocation (same dispatcher call), so no invalid state can commit — but the error is reported later than the post, and a handler reading cash mid-call could act on a stale value.
- Fix: make the post-and-sync pair one helper (`postCashEntry(state, ...)` returning state with cash recomputed) and use it everywhere, so a posting cannot exist without its cash sync; keep the hub check as the backstop.

## F2 — LOW: no committed reconciliation evidence

- Where: unit tests cover the ledger and invariants (`lat.md/tests/unit-core.md`), but no committed artefact records a rejected mismatch or a full-year reconciliation trace.
- Fix: add a scripted probe that mutates `finance.cashCents` without a posting and asserts the hub rejection code, and record it beside the reference-year artefacts.

## F3 — LOW: duplicated cash-equality check

- Where: `assertSummaryInvariants` line ~212 and `assertLedger` line ~1154 check the same equality.
- Why it matters: intentional (cheap tier vs full tier) but a future edit could update one and not the other.
- Fix: extract one `assertCashMatchesLedger(state)` helper called from both.

## Verdict

No live path was found that can commit a ledger/cash mismatch. The guarantee is held by `postLedgerEntry` (balance), the summary tier (cash equality every tick) and the full hub (cash + term loans + posting ids at every commit and read).
