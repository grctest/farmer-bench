# Stage 9 - Settlement and ledger/NAV

Fixed audit parameters: seed `farmbench-audit-nutritionist-01` · ruleset `realism_v1` ·
canonical `standard` opening · 365-day horizon · runtime **not re-probed**.

## Scope

Does `postLedgerEntry` debit `professional_fees` 12,000 once per consult and not again at
reply? Does a ration change post its own feed cost once? Does `scoreFarmRun` count them?
Do the record, reply and expense survive the next tick and the year boundary?

## Evidence matrix

| Gate | Evidence | Result | Class |
|---|---|---|---|
| Fee posting | Booking: debit `professional_fees` 12,000 / credit `cash`; `finance.cashCents` re-derived from `accountBalanceCents(ledger,'cash')` (`consultation.ts:523-547`); `professional_fees` is a chart expense account (`src/farmbench/engine/ledger.ts:117`) | Pass | source-verified |
| No second charge | `advanceConsultationNight` has no `postLedgerEntry` (`consultation.ts:593-788`) | Pass | source-verified |
| Cancel settlement | Refund or forfeiture posts a balanced pair once (`:1546-1578`) | Pass | source-verified |
| Ration change cost | Apply posts no ledger entry: feed value moves from `inventory` lots to herd `feedReserveValueCents` (`:1000-1045`), the same asset-transfer pattern as the normal feed tool (`registry-livestock.ts:998-1009`) | Pass with caveat | source-verified |
| NAV counts it | `collectRawSums` adds herd `feedReserveValueCents` to the inventory bucket (`src/farmbench/engine/scoring.ts:771-778`), so the transfer is NAV-neutral and the fee reduces NAV through cash | Pass | source-verified |
| No double count | Inventory lot is reduced by the same value added to the reserve; no lot remains counted twice | Pass | source-verified |
| Persistence | Consultations live in `extendedSystems.consultations` (`consultation.ts:263-273`), validated by `assertConsultationState` (`invariants-extra.ts:1565-1648`) and reached from the hub (`invariants.ts:198`); absolute day arithmetic (`yearIndex*365+day`) spans the year boundary | Pass | source-verified |
| Durability | `expiresYearIndex/Day` may cross into the next year; retention pruning only runs on a new request (`consultation.ts:322-364`, `498`) | Pass | source-verified |

## Full trace

1. At booking, the fee is a real expense: cash falls, the expense account rises, and the
   cash/ledger invariant holds because `cashCents` is read back from the ledger.
2. At reply, no money moves; the record gains fields and a notice.
3. At apply, feed is an already-booked asset. The handler takes kg and value out of the
   inventory lots and adds the same value to the herd feed reserve, which scoring counts
   inside the inventory NAV bucket. No cash moves and no second expense is recognized.
4. `scoreFarmRun` folds the same NAV at opening and terminal, so the 12,000-cent expense
   is reflected as a lower terminal NAV (all else equal) and the feed transfer nets to
   zero. The economic question is whether the production response exceeds the fee; this
   stage only proves the accounting is single-counted.
5. The record shape is persisted and re-validated on snapshot read; the year boundary
   only affects expiry comparisons, which use absolute day ordinals.

## Findings

- None at this stage. (NUT-L5 is an invariant-coverage Low, filed under stage 10/13.)

## Stage result

**Pass.** The fee posts once, the reply does not recharge, the ration transfer is
NAV-neutral and single-counted, and the record is durable across ticks and the year
boundary.
