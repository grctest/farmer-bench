# Stage 3 - Night auto-settlement

Advance to Night and trace `src/farmbench/engine/financial-lifecycle.ts` auto-settlement of the same record.

## What works

Two independent Night passes can settle an expired verified record, and both are guarded:

- **Path A - `advanceFinancialLifecycles`** (`financial-lifecycle.ts:245-300`), driven by `finance/lifecycle-night.ts:39` in the Night composer. For a verified record whose term ended:
  - if the note is already `credits settled`, it only flips `status` to `expired` and records the id - no payment (`:249-252`);
  - otherwise it prices with `ecosystemCreditPaymentCents`, posts `cash debit / other_income credit`, pushes a notice and returns the record with `note: 'credits settled'` and `status: 'expired'` (`:253-292`).
- **Path B - `expireEcosystemRecordsForState`** (`ecosystem-markets.ts:667-745`), reached from `compliance.ts:319`. It first expires the records (`expireEcosystemRecords`, `:639-659`), then pays only if the record is `expired`, not already settled (`ecosystemCreditsSettled`, `:685`), and was `verified` in the pre-pass record set (`:686-687`). It posts the same balanced entry and stamps `note`, `settledYearIndex`, `settledDay` (`:720-728`).

Whichever pass runs first pays; the second sees the marker (or the already-expired status, since Path B returns early when nothing newly expired, `:674-677`) and does not pay again.

## What is missing

- `E-03` (Low): the two passes price differently - Path A uses `ecosystemCreditPaymentCents(program, creditsIssued)` and requires the program option; Path B pays the persisted `settlementQuoteCents`. The quote is stamped from the same formula at verification, so they agree in practice, but nothing reconciles them if a program rate changes mid-season.
- `E-03` (Low): the notice keys differ - Path A uses `NOTICE-ECOSYSTEM-SETTLED-${record.id}` via `pushNotice`, Path B uses `uniqueNoticeId('NOTICE-ECOSYSTEM-SETTLED-${record.id}-${clock.yearIndex}', ...)`. A dedupe-by-id consumer cannot recognise the two as the same settlement event.
- Path A settles only when `options.ecosystemPrograms` is supplied (`finance-system.ts:124,160-162`); with no programs the record expires unpaid and Path B may still pay the quote. This is a reachability split worth documenting.

## Exact fix

Have one pass own settlement (e.g. Path B) and make the other only expire; or share one pricing helper and one notice id between them, and reconcile the quote with the program price.

## Verdict

Functional for at-most-once; pricing/notice consistency is Low-severity.
