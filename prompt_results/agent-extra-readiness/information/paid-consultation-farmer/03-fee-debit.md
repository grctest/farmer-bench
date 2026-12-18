# Stage 3 — Fee debit

**Question:** does `requestConsultation` charge the documented fee as a real cash outlay?

## What works

- `src/farmbench/engine/consultation.ts#requestConsultation` prices the booking from `SPECIALISTS[id].costCents` (never from a caller-supplied amount), applies the vet's persisted standing via `reputationServiceFeeMultiplier(getReputationScore(state, COUNTERPARTY.vet))`, floors at 1 cent, and **requires `state.finance.cashCents >= feeCents`** before booking (`INSUFFICIENT_FUNDS` otherwise). Source-verified, ~463–477.
- The fee is a real double-entry outlay: `postLedgerEntry(state.ledger, clock, "Consultation: <label>", [{professional_fees, debit, feeCents}, {cash, credit, feeCents}])`, then `finance.cashCents = accountBalanceCents(ledger, 'cash')` (~523–547). `src/farmbench/engine/ledger.ts#accountBalanceCents` (418) computes an asset account as `debitsCents - creditsCents`, so a `cash` **credit** genuinely reduces spendable cash. The ledger is balanced by construction and re-checked by `assertLedgerBalanced`.
- The charged amount is published on the result (`data.costCents`) and persisted on `ConsultationRecord.costCents`, republished by `status` and by `consultationAlerts` (`costCents`). The invariant `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` (1565) rejects a record whose `costCents` does not equal the catalog fee (vet allowed a ±10% standing band), so an agent cannot self-attest a cheaper consult.
- `consult_union_rep` and the `request_consultation` alias both land in the same `requestConsultation` → ledger path; there is no second, free booking route.
- Cancellation is also a real settlement: `consultation.ts#cancelConsultation` (1529–1645) refunds `professional_fees`/`cash` before arrival, or posts a `losses` debit / `professional_fees` credit forfeiture once the reply is due, and reverses reputation. Both cases rewrite `finance.cashCents`.

## What is broken or missing for an AI agent

- **Finding F5 (LOW):** the fee is expensed at booking, not recognised on delivery. A cancellation before arrival refunds it, so the net effect is correct, but a delivered consult's cost is booked up to six days before its answer exists. This is a timing/accounting disclosure matter, not a missing debit; `lat.md/finance-night.md` describes booking-time expense conventions.
- The per-specialist cap that limits how much an agent can spend with one expert is counted from retained records (Stage 7 / F1), so a determined spender can pay more than six fees to one specialist in a year after retention pruning. The *fee* is real each time; the *budget* is the weak part.
- No runtime probe was run; the debit is established from the ledger post + `accountBalanceCents` sign convention and the live caller chain `manage_consultation.request` → `requestConsultation` → `postLedgerEntry` → `accountBalanceCents`.

## Evidence

- `src/farmbench/engine/consultation.ts#requestConsultation`, `#SPECIALISTS`, `#cancelConsultation`, `#ConsultationRecord.costCents`.
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#assertLedgerBalanced`.
- `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState`.
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` `request`/`cancel` cases.
- `lat.md/information-programs.md#Professional consultations`; `lat.md/tools.md` line 53.
