# Stage 9 - Settlement and ledger/NAV

**Gate:** `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at `ratePerAcre × acres`; the enabling planting does not charge a second time; `scoreFarmRun` counts the expense and the resulting stand/seed drawdown in NAV; +2 honouring is applied once; booking, stand, expense and reputation survive the next tick and the year boundary.

**Basis:** seed `farmbench`, ruleset `realism_v1`, canonical `standard` opening, 365 days / 1,460 ticks. Source-only; runtime not re-probed.

## Evidence matrix

| # | Claim | Evidence (current source) | Class |
|---|---|---|---|
| 9.1 | Settlement debits `contractor_expense` and credits cash | `postLedgerEntry(next.ledger, clock, 'Contractor booking ...', [debit contractor_expense / credit cash], ...)` (`src/farmbench/engine/coop-system.ts:1414-1434`); the account exists (`src/farmbench/engine/ledger.ts:95`) | source-verified |
| 9.2 | The amount is the locked `ratePerAcre × acres` | `costCents = item.amountCents`; the booking stored `lockedCostCents = Math.round(ratePerAcre * acres)` (`hire-contractor.ts:602-613, 641-648`) | source-verified |
| 9.3 | It posts once | The scheduled item is removed in the same state update (`coop-system.ts:1435-1437`); the notice-id guard skips a replay (`1154-1155`). The posting has no ledger `onceKey` (1414-1426) - the guard is item removal plus notice dedupe | source-verified |
| 9.4 | The enabling planting does not charge the contractor rate a second time | `plant_field` posts seed and owned-machine costs only (`registry-work-order-planting.ts:1717-1726`; scheduler `scheduler/index.ts:1440-1495`); the contractor rate is posted only at Night | source-verified |
| 9.5 | But the owned-machine cost is additive to the contractor fee | The plant order runs on the farm's planter/operator and posts its fuel/wear/wages; Night charges the full contractor rate too (`coop-system.ts:1414-1454`) | source-verified (finding CP-02) |
| 9.6 | `scoreFarmRun` counts the expense | `contractor_expense` is a ledger expense account, so it enters profit through the same journal (`src/farmbench/engine/scoring.ts:1291-1360`); `scoreFarmRun` computes profit as terminal minus opening NAV. | source-verified |
| 9.7 | The booked cost is carried as a NAV liability until settlement | `outstandingObligationsCents` adds every unsettled `contractor_booking` amount (`scoring.ts:1554-1585`), consumed by `navCore` (line 837) | source-verified |
| 9.8 | Stand and seed drawdown reach NAV | Seed inventory is an inventory asset; the stand is priced in the growing bucket (`scoring.ts:1480-1502`, `growingCropValueCents`). | source-verified |
| 9.9 | +2 honouring is applied once | `adjustReputation(..., COUNTERPARTY.contractor, 2, 'contractor booking honoured', clock)` at settlement (`coop-system.ts:1427-1454`); the item is removed so it cannot repeat | source-verified |
| 9.10 | Booking, stand, expense and reputation persist across ticks and the year boundary | No year-rollover pruning of `scheduled`, `workOrders`, `ledger` or `reputation` (`advancePhase`, `src/farmbench/engine/clock.ts:99-131`); `dueYearIndex` keeps a next-year booking due in its own year (`coop-system.ts:1144-1151`); reputation is persisted state (`reputation.ts:196-249`) | source-verified |
| 9.11 | Reused booking ids can make settlement skip or double-notice | The settlement skip keys on `NOTICE-CONTRACTOR-BOOKING-${item.id}` (`coop-system.ts:1154-1155`), and the forfeiture notice id is `NOTICE-CONTRACTOR-FORFEIT-${item.id}` with no dedupe (`796`); booking ids are not year-scoped (`hire-contractor.ts:615-621`) | source-verified (finding CP-04) |

## Full trace

- **Public tool / action / schema:** `hire_contractor` (booking), `cancel_contractor_booking`, Night pass; reads through `get_observation`/`get_machinery_status`.
- **Registration / availability predicate:** machinery group.
- **Handler:** `settleDueContractorBookings` (`coop-system.ts:1138-1457`), called by `runNightDomainPasses` (`labor-system.ts:550-555`).
- **Engine mutation:** ledger posting; `finance.cashCents` recomputed from the ledger (`accountBalanceCents`); item removal; reputation +2.
- **Scheduler / Night caller:** labor Night pass inside the canonical tick (`CANONICAL_SYSTEM_ORDER` `src/farmbench/engine/tick.ts:26-43`).
- **Persisted state / invariants:** balanced ledger (`assertLedgerBalanced`), cash equals the `cash` account (`invariants.ts`), reputation 0..100, unique notice/scheduled ids.
- **Observation / alert:** `CONTRACTOR_BOOKING_SETTLED` notice (`coop-system.ts:1438-1448`); booking row removed next read; NAV breakdown.
- **Ledger / NAV settlement:** one `contractor_expense` debit / `cash` credit; NAV liability released.
- **Exact source symbols:** `settleDueContractorBookings`, `postLedgerEntry`, `accountBalanceCents`, `adjustReputation`, `outstandingObligationsCents`, `scoreFarmRun`, `computeNav`.
- **Evidence class:** source-verified.

## Assessment

**Pass (with caveats).** The live settlement is balanced, single-posting on a clean id, priced from the locked rate × acres, reflected once in NAV (liability at hire, cash at settlement), and the +2 standing is applied once. The caveats are CP-02 (the owned-machine cost is still paid alongside the fee) and CP-04 (year-less booking ids can skip settlement or duplicate a notice id across repeat bookings).
