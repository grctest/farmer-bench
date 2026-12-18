# Stage 9 - Settlement and ledger/NAV

> Audit record: seed `subq-audit-spraying-2026` (chosen, not run) · ruleset `realism_v1` · opening `standard` · horizon 365 days / 1,460 ticks · source-only, runtime not re-probed.

**Verdict: Fully functional** for the settlement mechanics. The fee posts once, the enabling application does not post the contractor fee a second time, the booked cost is carried as a NAV payable until settlement, and the honouring standing gain is applied once. The economic defects of the surrounding loop are recorded in stages 2-8 and 12.

## Evidence matrix

| Check | Evidence | Class | Result |
|---|---|---|---|
| `postLedgerEntry` debits `contractor_expense`, credits `cash` | Booked: (`src/farmbench/engine/coop-system.ts:1414-1426`); immediate: (`src/farmbench/tools/registry/machinery/hire-contractor.ts:1211-1223`); account exists (`src/farmbench/engine/ledger.ts:95`) | source-verified | Pass |
| Amount is `ratePerAcre × acres` | Locked at hire `Math.round(ratePerAcre * acres)` (`hire-contractor.ts:613`); settled from `item.amountCents` (`coop-system.ts:1156`) | source-verified | Pass |
| Exactly once | Item removed after posting (`coop-system.ts:1435-1437`) plus notice-id dedupe (`:1154-1155`); committed test replays the Night and asserts no new posting (`tests/unit/engine/contractor-forfeiture.test.ts:112-119`) and CS-01/CS-04 (`tests/unit/entity-readiness/contractors-custom-spraying.test.ts:101-118, 225-248`) | source-verified / committed-artifact | Pass |
| Enabling application does not charge the contractor fee again | `contractorBookingFieldEffect` returns state for spraying (`coop-system.ts:1021-1026`); the spray posts product/inventory only (`crop-operations.ts:946-982`) | source-verified | Pass |
| `scoreFarmRun` counts the expense and crop-quality change | Expense flows through cash; NAV reads the ledger (`src/farmbench/engine/scoring.ts:827-837`); booked cost is an outstanding obligation (`scoring.ts:1554-1585`); crop quality reaches NAV through lot/stand valuation (`scoring.ts`, `src/farmbench/engine/crop-valuation.ts`) | source-verified | Pass |
| Booking is a NAV liability until Night removes it | `outstandingObligationsCents` includes `contractor_booking` items with `settled !== true` (`scoring.ts:1565-1575`) | source-verified | Pass |
| +2 honour applied once | `adjustReputation(..., +2)` after settlement (`coop-system.ts:1427-1454`); CS-04 asserts a replay adds nothing (`contractors-custom-spraying.test.ts:234-238`) | source-verified / committed-artifact | Pass |
| Booking, application and expense survive the next tick and year boundary | Scheduled items carry `dueYearIndex` and settle on absolute day `yearIndex*365+day` (`coop-system.ts:1144-1151`); reputation is persisted (`reputation.ts:196-249`); spray stamps are on `FieldState` (`crop-operations.ts:1118-1214`) | source-verified | Pass |
| Forfeiture settles once and does not double-post | Committed test `contractor-forfeiture.test.ts:112-119`; notice removal path (`coop-system.ts:1154-1155`) | committed-artifact | Pass |

## Full trace

- **Public tool/action and schema**: `hire_contractor`, `cancel_contractor_booking`; settlement is engine-side in the Night pass.
- **Registration and availability**: machinery orders 72 and 72.5.
- **Handler/settler**: `settleDueContractorBookings` (`coop-system.ts:1138-1457`); `settleBookingForfeiture` (`:740-816`).
- **Engine mutation**: ledger postings, `finance.cashCents` recomputed from `accountBalanceCents(ledger, 'cash')` (`coop-system.ts:1429-1434`), scheduled removal, notice append, reputation update.
- **Scheduler/Night caller**: `runNightDomainPasses` (`src/farmbench/engine/labor-system.ts:520-559`), which runs for owner-only and hired-crew farms; the finance composer also carries contractor settlement wiring (`lat.md/finance-night.md`).
- **Persisted state and invariants**: `ledger.postings` (monotonic `POST-` sequence), `finance.cashCents`, `scheduled[]`, `reputation`, `notices`; `assertLedgerBalanced`, `assertStateInvariants`.
- **Observation/alert**: `CONTRACTOR_BOOKING_SETTLED` / `CONTRACTOR_BOOKING_FORFEITED` notices and the `contractor` observation block.
- **Ledger/NAV settlement**: debit `contractor_expense` (or `structures` for tile), credit `cash`; forfeiture posts 25% to cash or `accounts_payable` through `postUncoveredObligation`.
- **Exact symbols**: `settleDueContractorBookings`, `settleBookingForfeiture`, `contractorBookingCancellationCents`, `postLedgerEntry`, `outstandingObligationsCents`, `adjustReputation`.
- **Evidence class**: source-verified; committed-artifact for the replay/standing expectations.

## Gate classification

| Gate | Result |
|---|---|
| Exposed | Pass |
| Reachable | Pass |
| Executed | Pass - settlement runs Night |
| Effective | Pass - cash and standing change |
| Observable/recoverable | Pass - notices with codes; `get_contractor_market` hint |
| Settled/durable | Pass - once-only, survives replay and year boundary |
| Repeatable/economical | Partial - the accounting is sound but the service value is not (stage 12) |

## Assessment

Settlement is the cleanest layer: one balanced posting per booking, a persisted liability in between, no double charge from the spray, and a replay-safe forfeiture. Note that the 25% forfeiture only charges a quarter of the liability, so NAV rises by the unpaid remainder when a booking lapses; that is the intended consequence of carrying the full locked cost as a payable, but it makes cancel-after-use economically attractive (`CSP-04`).
