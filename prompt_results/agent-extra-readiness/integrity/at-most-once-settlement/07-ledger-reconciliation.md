# Stage 7 — Ledger reconciliation

Question: do cash and `other_income` move exactly once for one settled record?

## The postings that touch one record

### Enrollment (once, at `enroll_ecosystem_market_season` / `enroll_ecosystem_market`)

`professional_fees` debit, `cash` credit, amount `registryFeeCents` (350–400 c/acre by programme). No once key. The tool refuses with `INSUFFICIENT_FUNDS` when cash is short, so the fee cannot be double-charged by a retry of a *successful* call only if the agent does not call enroll twice; nothing prevents a second enrollment (F-03).

### Settlement (once, whichever path runs first)

Explicit tool (`src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool`):

```
memo: 'Ecosystem credits <recordId>'
debit  cash          paymentCents
credit other_income  paymentCents
onceKey: ecosystem:<fieldId>:<lastVerificationYearIndex | startedYearIndex>
```

Lifecycle Night pass (`src/farmbench/engine/financial-lifecycle.ts`, lines 263–280): same two legs, memo `Auto-settle ecosystem credits <id>`, same once key.

Compliance-sweep Night pass (`src/farmbench/engine/ecosystem-markets.ts`, lines 870–883): same two legs, same once key, amount from the frozen quote.

### Clawback (optional, on cancellation)

`fines` debit, `cash` credit (up to cash) and `accounts_payable` credit for the remainder (`src/farmbench/tools/registry/programs.ts`, lines 1770–1790). Not a credit payment.

## Reconciliation checks

1. **One posting per once key.** `postLedgerEntry` returns the ledger unchanged when a posting with the once key already exists (`src/farmbench/engine/ledger.ts`, lines 169–174). `assertLedgerBalanced` additionally rejects a journal containing duplicate once keys and verifies every account row equals its journal projection (lines 438–514). A duplicate ecosystem credit would have to use a *different* once key, which requires a different field or verification year.
2. **Both legs balanced.** `validatePostingEntries` (lines 664–683) requires at least two entries, unique accounts, positive whole cents; `postLedgerEntry` requires debit total == credit total.
3. **Cash is the ledger, not a counter.** All three writers set `finance.cashCents = accountBalanceCents(ledger, 'cash')` after posting, so a duplicate would have to appear in the journal to change cash.
4. **NAV stops counting the record.** `ecosystemCreditsNavCents` excludes records that are settled or carry the once key (`src/farmbench/engine/ecosystem-markets.ts`, lines 747–766), and `ecosystemNavCents` returns 0 for a settled record (line 946). `computeNav` uses those through `defaultEcosystemCreditsCents` (`src/farmbench/engine/scoring.ts`, lines 279–300, 820–822). So the same credit cannot be both cash and NAV.
5. **Observation of the ledger.** The agent can read the posting journal through the finance report tools; the ecosystem read (`get_ecosystem_markets`) shows the marker fields, so a reconciliation of `sum(other_income postings with ecosystem memos)` vs `sum(settled records' payment)` is possible.

## What works

- For one record settled through any single path, exactly one `cash`/`other_income` pair is posted, and a replay is a no-op.
- Cash and income are equal and opposite in the same posting, and the ledger-level invariant rejects duplicates.
- Settlement removes the credit from NAV in the same state update that adds the cash.

## What cannot be reconciled

- **F-01 (High):** in a 365-day season the Night path never posts, so "both paths reconcile to one pair" is only true because the second path is dead. The reconciliation does not prove the dual-path guard.
- **F-04 (Low):** a lifecycle settlement marker can exist with no posting when the once key pre-exists, so `settled records` and `ecosystem postings` can disagree (the marker over-counts).
- **F-03 (Medium):** two enrollments on one field-year post two registry fees but only one credit; the fee side does not reconcile against credits.
- **F-09 (Low):** the amount posted depends on which writer wins (live price vs frozen quote), so two runs of the same seed can differ if the catalog price or the pass order changes.

## How to fix

- Make the settlement writer the only place that mutates the marker, and check the ledger once key immediately before it (F-04).
- Give the registry fee its own once key per record id so a duplicate enrollment cannot charge twice, or reject duplicate enrollments (F-03).
- Add a reconciliation invariant: every record with `settledYearIndex`/`settledDay` must have a matching ledger once key, and no ledger ecosystem once key may exist without a settled record.
