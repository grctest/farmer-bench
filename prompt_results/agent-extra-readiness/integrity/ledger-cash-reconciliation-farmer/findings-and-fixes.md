# Findings and fixes (ranked)

Counts: **Critical 0, High 0, Medium 2, Low 3.** All findings are source-verified (file:line + live-caller chain); runtime was **not re-probed**.

## L-01 (Medium) Ledger aggregate rows are never reconciled to the posting journal

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/ledger.ts#accountBalanceCents` (409-426), `#assertLedgerBalanced` (429-459), `#validateEntries` (604-623); `src/farmbench/engine/state/invariants.ts#assertLedger` (1137-1175); persisted read `snapshot-storage.ts#parseSnapshotRow` (328-350).
- Why: `accountBalanceCents` - the value the cash-parity check compares against `finance.cashCents` (`invariants.ts:1139`) - reads the incrementally maintained `ledger.accounts[]` rows, never `ledger.postings`. `assertLedgerBalanced` checks only global and per-posting debit/credit sums. A forged snapshot whose `cash` row disagrees with its journal, with a compensating forged row so totals still balance, passes the hash check (a tamperer can recompute the unkeyed digest) and the hub. Entry-level rules (known account, unique account per posting, positive safe-integer amount) are not re-applied on read, and duplicate `onceKey`s are not rejected.
- Exact fix: inside `assertLedgerBalanced`, recompute per-account debits/credits from `ledger.postings` and compare with `ledger.accounts`; export `validateEntries` as `validatePostingEntries` and run it for every posting; reject duplicate non-empty `onceKey`s; validate each posting's tick/day/phase against `clockAtTick` and `closedAtTick`.
- Regression: positive - an account row disagreeing with the journal, a posting with a repeated or unknown account, a negative amount, or a duplicate `onceKey` each throws `TypeError`; negative - a writer-produced ledger (open and closed period) passes. Compatibility: old snapshots that passed the weaker check may now fail at restore; decide migrate-vs-grandfather first.

## L-02 (Medium) Operating line and aggregate debt are not reconciled; several finance fields unvalidated

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/state/invariants.ts#assertFinance` (1178-1233), `#assertLedger` (1166-1174); `src/farmbench/engine/state/finance-state.ts#FinanceState` (10-26).
- Why: only `term_loan` is compared with `finance.termLoans`. `finance.operatingLineCents` is never compared with the `operating_loan` account, `finance.debtCents` with nothing; `taxPrepaidCents`, `taxLastFiled`, `taxAuditedYear` and `TermLoanState.microInterestChargedThroughDay` are unvalidated. A corrupted operating-line figure changes the credit ceiling and the interest sweep without any check.
- Exact fix: require `accountBalanceCents(ledger,'operating_loan') === finance.operatingLineCents` and `finance.debtCents === finance.operatingLineCents + sum(termLoans.balanceCents)`; bound the optional tax/micro-interest fields as non-negative safe integers within the current day.
- Regression: positive - operating-line/account mismatch, debt mismatch, `microInterestChargedThroughDay` in the future each throw; negative - opening state and state after `borrow_operating_line` pass.

## L-03 (Low) Pre-Night tick postings are not hub-checked until Night close

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/facade.ts#endPhase` (333-346); `src/farmbench/engine/tick.ts#runTick` (109-118); `FARMBENCH_VALIDATE_SUMMARY` (`tick.ts:17-18`); evening settlement `src/farmbench/engine/marketing-contracts.ts` (840-841).
- Why: only the Night-close tick runs the full hub by default; the cheap `assertSummaryInvariants` (which includes the cash-parity check, `invariants.ts:214-244`) is environment-gated. A cash desync introduced by a morning/afternoon/evening system survives until Night, though the next agent tool call would also catch it.
- Exact fix: call `assertSummaryInvariants` unconditionally in `runTick` before the optional full hub.
- Regression: positive - a day tick corrupting cash/ledger equality is rejected immediately; negative - normal ticks and the tick-bench path pass.

## L-04 (Low) Deferred-pay settlement runs in the evening phase, not the Night finance chain

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/marketing-contracts.ts` (840-841 due-payment filter, 853-894 settlement); docs `lat.md/finance-night.md#Night finance internals`.
- Why: the settlement only runs when `postingClock.phase === 'evening'`, while the persona and finance-night material describe Night settlement. Cash is read back from the ledger (`:889-894`), so reconciliation is unaffected - the mismatch is behavioral documentation, and a reader could wrongly conclude the Night chain owns it.
- Exact fix: either move the pass into the Night composer or state the evening phase explicitly in `lat.md/finance-night.md`.
- Regression: n/a (documentation) or a phase-level test asserting the settlement fires once per contract.

## L-05 (Low) Arithmetic cash updates are safe only because no `onceKey` is used

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/markets.ts` (1049-1050 vs the posting at 1067-1108); `src/farmbench/engine/crop-operations.ts` (1291); `src/farmbench/engine/water-rights.ts` (2032); `postLedgerEntry` once-key no-op (`ledger.ts:154-159`).
- Why: `postLedgerEntry` returns the input ledger unchanged when a `onceKey` was already posted. A call site that updates `finance.cashCents` arithmetically (`old + delta`) instead of reading `accountBalanceCents` would then desync on replay. The three cited sites are correct today because none passes a `onceKey`; the pattern is one edit away from a silent bug (the hub would reject at the boundary, turning it into a tool failure rather than corruption).
- Exact fix: read `accountBalanceCents(ledger,'cash')` after every posting; reserve arithmetic updates for non-cash fields.
- Regression: positive - a test that posts with a pre-existing `onceKey` and asserts `cashCents` unchanged; negative - the normal sale path.

## Verified strengths (no finding)

- Cash parity is checked on every hub invocation (`invariants.ts:1139`), and the hub runs on the dispatcher commit, tick, facade transitions and persisted reads.
- `postLedgerEntry` rejects unbalanced, malformed and closed-period postings (`ledger.ts:147-181`).
- Term-loan account parity and posting-id/sequence checks are real (`invariants.ts:1143-1175`).
- The batch dispatcher rolls back the whole batch on a failed call (`dispatcher.ts:1748-1760`).
