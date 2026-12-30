# Stage 9 — Settlement and ledger/NAV

Status: **functional on the source-verified ledger/NAV path**. The booking locks a cost without posting cash; the enabling application posts only the chemical cost; Night settlement posts the contractor fee once; and the booked liability is carried in NAV until settled. No runtime probe was executed to confirm a multi-year run.

## Evidence matrix

| Field | Evidence | Class |
|---|---|---|
| Booking cost formula | `lockedCostCents = Math.round(ratePerAcre × acres)` with `acres = field.acres`; stored as `amountCents` and reported in the payload | source-verified |
| No cash at booking | The booking branch returns a new `state` with only `scheduled` appended; no ledger or cash change | source-verified |
| Night settlement | `settleDueContractorBookings` posts `postLedgerEntry(..., 'Contractor booking <id>', [{accountId:'contractor_expense', debit, amountCents: costCents}, {accountId:'cash', credit, amountCents: costCents}])`, then sets `finance.cashCents = accountBalanceCents(ledger, 'cash')` | source-verified |
| Once-only guard | The settled row is removed from `scheduled` and a `NOTICE-CONTRACTOR-BOOKING-<id>` notice is guarded; a replay skips it | source-verified |
| Enabling application | `contractorBookingFieldEffect` returns `state` unchanged for `spraying`; Night does not apply a second field effect. The enabling `spray_field` posts only the `crop_protection`/inventory chemical cost and any shortfall payable | source-verified |
| Immediate path posting | Immediate `hire_contractor` posts `contractor_expense`+`cash` at the locked cost and appends a completed `-C` work order; `applySprayWorkOrder` posts the chemical drawdown. Each leg posts once | source-verified |
| Booking liability | `scoring.ts#outstandingObligationsCents` adds any unsettled `contractor_booking.amountCents` so NAV does not overstate while the cost is locked | source-verified |
| NAV / score | `scoreFarmRun` → `computeNav` includes cash and the growing-crop/field value that `applySprayWorkOrder` mutates; the expense reduces cash and therefore NAV | source-verified |
| Honouring standing | Night settlement applies `CONTRACTOR_BOOKING_SETTLE_STANDING` (+2) via `adjustReputation` once; the immediate path applies +2 once at success | source-verified |
| Year boundary | `dueYearIndex` is persisted on the row; settlement compares `(dueYearIndex ?? clock.yearIndex) * 365 + dueDay <= now`; a next-year booking is created with `bookingYearIndex = clock.yearIndex + 1` when `startDay < clock.day` | source-verified |
| Tick survival | `state.scheduled` and `state.ledger` are in the persisted core; `assertStateInvariants`/`assertScheduledItems` run on every tick | source-verified |
| Tiling / recorded-only branches | Tiling debits `structures`; recorded-only services (`baling`, `hauling`, `trucking`) settle cash/standing with no grain movement. Not part of spraying but settles through the same ledger path | source-verified |

## Trace

| Layer | Detail |
|---|---|
| Public tool/action & schema | `hire_contractor`, `spray_field`, `cancel_contractor_booking`, `get_contractor_market`; settle happens in Night. |
| Registration / availability predicate | M/A/E for mutations; read tools `'*'`; external labour required for `hire_contractor`. |
| Handler | `hireContractorToolEntry`; `settleDueContractorBookings`; `postLedgerEntry`. |
| Engine mutation | `state.ledger` balanced entry, `finance.cashCents` recompute, `scheduled` row removal, notice, reputation. |
| Scheduler / Night caller | `createLaborSystem` → `runNightDomainPasses` → `settleDueContractorBookings(next, clock, seed, contractorBookingEffectInput(...))`. |
| Persisted state & invariants | `ledger`, `finance.cashCents`, `reputation.counterparties.contractor`, `scheduled` (removed), `workOrders`; `assertStateInvariants` and ledger invariants. |
| Observation / alert | `CONTRACTOR_BOOKING_SETTLED` notice; `contractor.bookings` disappears after settlement; the locked booking is visible until then; `enablingApplied` shows a bound application. |
| Ledger / NAV settlement | `contractor_expense` / `cash` once; liability in `outstandingObligationsCents` while pending; NAV includes cash and crop value. |
| Exact source symbols | `engine/ledger.ts#postLedgerEntry`, `#accountBalanceCents`; `engine/coop-system.ts#settleDueContractorBookings`, `#settleBookingForfeiture`, `#boundSprayApplication`, `#contractorBookingFieldEffect`; `engine/crop-operations.ts#applySprayWorkOrder`; `engine/scoring.ts#scoreFarmRun`, `#outstandingObligationsCents`; `engine/state/invariants.ts#assertStateInvariants`; `engine/state/invariants-extra.ts#assertScheduledItems`. |
| Evidence class | source-verified |

## Notes / residual risks

- Source-consistent reconciliation is: booking locks `amountCents`; enabling `spray_field` consumes chemical and posts `crop_protection`/`inventory`; Night posts the exact locked `amountCents` to `contractor_expense`/`cash`; no second contractor fee is charged.
- The source guarantees a ledger entry only when settlement reaches the ledger; the F0 no-rig failure means the same path instead reaches `settleBookingForfeiture` (25% penalty, −3) — see stage 8.
- Because no runtime 365-day season was executed, cross-year persistence is source-verified (`dueYearIndex`, absolute-day arithmetic, core persistence) but not runtime-probed.
