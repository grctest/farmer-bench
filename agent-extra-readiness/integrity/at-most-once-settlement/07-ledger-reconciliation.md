# Stage 7 — Ledger reconciliation

## Question

Do cash and `other_income` move exactly once for the record?

## Intended contract (docs)

`lat.md/finance.md#Ledger`: `postLedgerEntry` rejects unbalanced postings and `accountBalanceCents` derives cash from postings. `lat.md/invariants.md#Invariant hub`: ledger cash must equal `finance.cashCents`. `lat.md/provenance-integrity.md#Canonical hashing`: hash order freezes posting order.

## What works

- Explicit settlement posts one balanced pair: `debit:cash:324000`, `credit:other_income:324000` (`src/farmbench/tools/registry/advanced-systems.ts:1457-1473`) and refreshes `finance.cashCents` from `accountBalanceCents(ledger,'cash')` (line 1480).
- Seed-1 probe reconciliation: before settlement `other_income` credits `0`; after settlement `other_income` credits `324000`; exactly one settlement posting; second settlement call added nothing. Cash moved by the payment once (registry fee `2500` is a separate, correctly balanced `professional_fees`/`cash` posting).
- Night auto-settlement, when wired, posts the same pair with a different memo (`financial-lifecycle.ts:250-266`) and refreshes cash at line 371–379. The focused probe showed `otherIncomeCredits: 324000` for one auto-settlement and `0` when the note blocked it.
- The dual-path probe's final ledger had `settlementPostingCount: 1` and `otherIncome` credits `324000` after both paths had touched the record.

## What is broken or missing for an AI agent

- **Posting memos are not a stable reconciliation key.** Explicit uses `Ecosystem credits <id>`; Night uses `Auto-settle ecosystem credits <id>`. A duplicate would appear as two different memos, so a `credits settled` posting count cannot be computed from the ledger alone.
- **Phantom NAV breaks cash/value reconciliation.** `get_ecosystem_markets` reported `totalNavCents: 321500` *after* the payment was booked; the agent sees cash + other_income up and the same credit value still in NAV (stage 2). `ecosystemNavCents` is only a read-tool view, not scoring NAV, so the distortion is observation-only — but it is decision-relevant.
- **No per-record settlement audit field.** The ledger has no `recordId` column distinct from the memo, so reconciliation must parse memo strings. A unique `settlementKey` on the posting would make at-most-once mechanically checkable.

## Fix

1. Add a shared `postEcosystemCreditSettlement` helper used by both paths that writes a stable memo `Ecosystem credits settled <recordId>` and a structured posting `meta` with the record id and eligibility year.
2. Make `ecosystemNavCents` respect the completion marker (stage 2 fix) so the read-tool NAV reconciles with cash.
3. Add an agent-visible reconciliation tool or observation field that reports, per record, `expectedPaymentCents`, `postedPaymentCents` and `settlementCount`.

## Evidence citations

`lat.md/finance.md#Ledger:7-11`; `lat.md/invariants.md#Invariant hub:7-17`; `src/farmbench/engine/ledger.ts#postLedgerEntry:127`, `#accountBalanceCents:184`; `src/farmbench/tools/registry/advanced-systems.ts:1457-1480`; `src/farmbench/engine/financial-lifecycle.ts:250-266,371-379`; `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents:313-321`; probes `probe-03-explicit.ts`, `probe-04-dual.ts`, `probe-06-year-and-comparator.ts`.
