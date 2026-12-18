# Stage 9 — Settlement and ledger/NAV

Audit record: seed `farmbench-audit-trucking-2026` · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · runtime not re-probed.

Stage question: does `postLedgerEntry` debit `contractor_expense` and credit cash exactly once at the locked cost, does the separate delivery path post its own freight/receivable once without double-charging the hire, does `scoreFarmRun` count the expense and any real inventory change in NAV, is +2 applied once, and do the booking, expense and reputation survive the next tick and year boundary?

**Stage result: Partial.** Within one season the settlement is correct and single-shot: one balanced posting, cash reconciled from the ledger, the item removed, the liability released and +2 applied once. Across a year boundary the booking identity is reused, so the settlement notice can suppress a later booking forever (TRK-H1) and a forfeiture can duplicate a notice id (TRK-H2). Booking invariants are shallow (TRK-L7).

## Evidence matrix

| Claim | Evidence class | Source symbol | Verdict |
|---|---|---|---|
| Immediate settlement posts one balanced `contractor_expense`/cash entry | source-verified | `hire-contractor.ts` (1211-1223) | Pass |
| Immediate settlement reconciles `finance.cashCents` to the ledger | source-verified | (1266-1270): `accountBalanceCents(chargedLedger, 'cash')` | Pass |
| Booked settlement posts one balanced entry at the locked cost | source-verified | `coop-system.ts#settleDueContractorBookings` (1414-1434) | Pass |
| Booked settlement removes the item and cannot post twice in a year | source-verified | (1154-1155) notice dedupe; (1435-1437) item removed | Pass |
| A second booking in a later year settles correctly | source-verified | Booking id excludes the year (hire-contractor 615-621); notice id is `NOTICE-CONTRACTOR-BOOKING-<id>` (coop-system 1154) | Fail (TRK-H1) |
| The delivery path posts its own freight and sale once | source-verified | `logistics.ts#haul_load` freight posting (1230-1246); `applyHaulWorkOrder` single received-lot key (`crop-haul.ts` 463-470); `settle_elevator` |
| The hire is never double-charged by the delivery path | source-verified | No shared ledger key or state between `contractor_booking` and `delivery`/`haul_grain`; the hire's recorded-only path posts only its own memo | Pass |
| NAV counts the pending booking as a liability | source-verified | `scoring.ts#outstandingObligationsCents` (1565-1575) | Pass |
| NAV counts the settled expense through cash | source-verified | Cash balance is a NAV asset; the expense has no inventory contra | Pass |
| +2 is applied once on honouring | source-verified | Immediate: one `adjustReputation` per handler call (1262-1276), dispatcher idempotency; booked: one per settled item (1427-1454), item removed | Pass |
| +2 is applied once on a repeat Night | source-verified | Removed item + notice id check (1154-1155) | Pass within a year |
| −3 is applied once per forfeiture | source-verified | `settleBookingForfeiture` (787-814); item removed | Pass per item; duplicate notice on id reuse (TRK-H2) |
| Booking, expense and reputation survive the next tick | source-verified | Scheduled item and reputation are persisted state; the ledger posting is in the journal | Pass |
| They survive the year boundary | source-verified | `dueYearIndex` handles the clock, but id/notice reuse breaks settlement | Fail (TRK-H1, TRK-H2) |
| Booking invariants protect the settlement fields | source-verified | `invariants-extra.ts#assertScheduledItems` (755-775) checks amount/quantity/service/field only | Partial (TRK-L7) |

## Full trace

- **Public tool/action and schema.** `hire_contractor` (immediate/booked), `cancel_contractor_booking`; settlement is engine-side.
- **Registration and availability predicate.** As stage 4.
- **Handler.** `hireContractorToolEntry`; `settleDueContractorBookings`; `settleBookingForfeiture`.
- **Engine mutation.** `postLedgerEntry` (`engine/ledger.ts`) with `contractor_expense`/cash; `adjustReputation`; scheduled-item removal.
- **Scheduler/Night caller.** `labor-system.ts#runNightDomainPasses` (line 550) inside the `labor` tick slot after `scheduler` and before `finance` (`tick.ts#CANONICAL_SYSTEM_ORDER` 26-43).
- **Persisted state and invariants.** Journal postings, `finance.cashCents`, `reputation.counterparties.contractor`, `scheduled[]`, `notices[]`, `programsState.funds['contractor_booking_deferrals:<id>']`; `assertStateInvariants` at Night and after each mutating tool.
- **Observation/alert.** `CONTRACTOR_BOOKING_SETTLED`, `CONTRACTOR_BOOKING_DEFERRED`, `CONTRACTOR_BOOKING_EXPIRED`, `CONTRACTOR_BOOKING_WINDOW_MISSED`, `CONTRACTOR_BOOKING_FORFEITED`; booking rows in observation.
- **Ledger/NAV settlement.** At booking NAV −locked; at settlement NAV unchanged (cash −locked, liability −locked); at forfeiture NAV +0.75 × locked relative to the booked state, i.e. −25% vs. pre-booking.
- **Exact source symbols.** `postLedgerEntry`, `accountBalanceCents`, `settleDueContractorBookings`, `settleBookingForfeiture`, `outstandingObligationsCents`, `scoreFarmRun`, `adjustReputation`.
- **Evidence class.** source-verified. No runtime probe, so no terminal NAV number is claimed.

## Stage findings

- **TRK-H1 (High)** — later-year rebooking with a reused id never settles.
- **TRK-H2 (High)** — reused id duplicates forfeiture/expiry notices.
- **TRK-L7 (Low)** — booking invariants do not validate the spec or rate arithmetic.

## Stage verdict

One-season settlement is sound and NAV-consistent. The year boundary is where durability fails: booking identity is not unique across years, and settlement dedupes on that identity.
