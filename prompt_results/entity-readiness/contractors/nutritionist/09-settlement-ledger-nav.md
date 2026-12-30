# 9. Settlement and ledger/NAV

## Scope

Verify `postLedgerEntry` debits `professional_fees` 12,000¢ exactly once per
consult and does not charge again when the reply arrives; a ration change
triggered by the advice posts its own feed costs once; and `scoreFarmRun`
counts them in NAV. Check the consult record, reply and expense survive the next
tick and the year boundary.

## Evidence matrix

| Check | Tool / schema | Handler | Mutation | Ledger / NAV | Persistence / invariant | Symbol | Evidence |
|---|---|---|---|---|---|---|---|
| Fee posting | request | `requestConsultation` | `postLedgerEntry` with `professional_fees` debit + `cash` credit | exact fee once | `posting` retained; finance.cash = account balance | `ledger.ts#postLedgerEntry` | source-verified |
| No reply re-charge | reply | `advanceConsultationNight` | no ledger call | none | record retains cost | `advanceConsultationNight` | source-verified |
| Account in chart | `professional_fees` | `CHART_OF_ACCOUNTS` | expense type | NOT an asset in `computeNav`; cash drop only | `assertLedgerBalanced` | `ledger.ts#CHART_OF_ACCOUNTS` | source-verified |
| Ration feed value once | apply_advice | `applyNutritionistAdvice` | removes kg/value from inventory lots, adds same value to `herd.feedReserveValueCents` | value-neutral; later consumption charges `livestock` expense | inventory + herd reserve both in `collectRawSums` | `scoring.ts#collectRawSums` | source-verified |
| No cash mint on apply | apply_advice | `applyNutritionistAdvice` | no cash/ledger | none | — | `applyNutritionistAdvice` | source-verified |
| NAV includes fee | `scoreFarmRun` | `computeNav` | — | cash lower by fee, `professional_fees` expense not added back | `scoreFarmRun` | `scoring.ts#scoreFarmRun` | source-verified |
| Cancellation ledger | cancel | `cancelConsultation` | refund credit/debit or `losses` forfeiture | balanced | notice | `cancelConsultation` | source-verified |
| Tick survival | `runTick` | all systems | — | — | `assertStateInvariants` checks consultations | `invariants.ts#assertStateInvariants` | source-verified |
| Year boundary | expiry uses absolute dates | `consultationIsFresh` / `addInfoDays` | — | — | invariant allows `expiresYearIndex >= arrivalYearIndex` | `consultationIsFresh` | source-verified |

## Trace

- **Booking posting:** `requestConsultation` builds a balanced entry
  `professional_fees` (debit, expense) / `cash` (credit) and sets
  `finance.cashCents = accountBalanceCents(ledger, 'cash')`. The fee is exactly
  `record.costCents` (12,000 at neutral standing).
- **Reply:** `advanceConsultationNight` performs no ledger writes; the fee is
  never re-charged.
- **Ration apply:** no ledger entry; inventory lots are decremented by the
  drawn kg and their value, and the same value moves to
  `herd.feedReserveValueCents`. Both sit in `collectRawSums` inventory bucket,
  so NAV is unchanged by the transfer (but the herd now holds the feed).
  Consumed feed is charged on the livestock tick from the herd reserve, once.
- **NAV:** `computeNav` (inside `scoreFarmRun`) counts cash + inventory +
  herd feed reserve. `professional_fees` is an expense, not an asset, so the
  consult's economic cost appears as the cash reduction only; it is not
  double-counted in NAV.
- **Durability:** the consult record/reply lives in
  `extendedSystems.consultations.requests`; `assertConsultationState` validates
  ids, caps, cost band, brief quality, conflict equality, suggestion vocabulary,
  expiry ordering and secondOpinion shape on every tick. `expiresYearIndex`
  permits the next year, and `consultationIsFresh` compares absolute dates, so a
  reply and its expiry survive a year boundary. The fee posting remains in the
  ledger postings (monotonic `POST-` ids).
- **Cancellation:** pre-arrival refund reverses the booking (credit
  `professional_fees`, debit `cash`); post-arrival forfeiture reclassifies to
  `losses` (debit `losses`, credit `professional_fees`). Cash is recomputed from
  the ledger in both branches.

## Stage outcome

**Settled / durable: functional (source-verified).** One balanced fee posting,
no re-charge, value-neutral feed transfer, NAV reconciliation and tick/expiry
invariants all hold.
