# Stage 09 — Settlement and ledger/NAV

**Status:** Pass (source-verified). **Evidence class:** source-verified.

## Intent

- `postLedgerEntry` debits `contractor_expense` and credits cash exactly once
  at `ratePerAcre × acres`.
- The separate delivery path posts its own freight/receivable once and never
  double-charges the hire.
- `scoreFarmRun` counts the expense and any real inventory change in NAV.
- +2 honouring is applied once; the recorded-only booking, expense and
  reputation survive the next tick and year boundary.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Immediate charge posts once | single balanced `postLedgerEntry` of `costCents` (debit `contractor_expense`, credit `cash`) — `hire-contractor.ts` | source-verified |
| Future booking charge posts once at Night | `settleDueContractorBookings` posts `item.amountCents` once, removes the item, and adds a `NOTICE-CONTRACTOR-BOOKING-<id>` guard | source-verified |
| `amountCents` = rate × acres | `lockedCostCents = Math.round(ratePerAcre * acres)`; stored on booking; immediate uses same formula | source-verified |
| Ledger balance | `postLedgerEntry` rejects unbalanced entries; trucking callers post balanced pairs | source-verified |
| Cash reconciliation | `finance.cashCents = accountBalanceCents(ledger, 'cash')` after posting | source-verified |
| Delivery path separate | `schedule_delivery` / `haul_load` / `settle_elevator` are separate handlers; the trucking branch never posts freight or a receivable | source-verified |
| NAV counts expense | `scoreFarmRun` → `computeNav` reads `state.finance.cashCents` (already reduced) and no asset is added; profit drops by the expense | source-verified |
| Booked obligation in NAV | `outstandingObligationsCents` adds `bookedContractorCents` for unsettled `contractor_booking` items; NAV drops by the locked cost at booking time — `scoring.ts` | source-verified |
| Settlement keeps NAV flat | booking → NAV −locked; settlement pays cash (NAV unchanged because the obligation is released by the same amount) — consistent with the test spec in `contractors-custom-trucking.test.ts` (CT-04/CT-10), read but not executed | committed-artifact |
| +2 honoured once | `adjustReputation(..., +2)` at settlement; the due item is removed and the notice-id guard skips a replay — `coop-system.ts` | source-verified |
| No double charge on delivery | the delivery path charges freight/creates its own receivable; no shared ledger key with the hire | source-verified |
| Persistence across tick | ledger, finance, reputation, `programsState.funds` markers live in `FarmState`; `runTick` advances clock only | source-verified |
| Year boundary | `contractorPoolCrewDays` uses `yearIndex`; `dueYearIndex` is persisted; scheduled items survive `advancePhase` | source-verified |
| Invariants | `assertStateInvariants` includes `assertScheduledItems` and `assertReputation` | source-verified |

## Complete trace (stage 09)

- **Public tool / action** — `hire_contractor` (immediate and bookOnly),
  `cancel_contractor_booking`, and Night settlement.
- **Schema** — response publishes `lockedCostCents`, `quotedRatePerAcre`,
  `ratePerAcre`, `cancellationPenaltyCents`.
- **Availability** — `M/A/E`; external-labour gated.
- **Handler** —
  - immediate: `postLedgerEntry` in `hireContractorToolEntry`.
  - future: `settleDueContractorBookings` in `coop-system.ts` (called by
    `labor-system.ts#runNightDomainPasses` from `runTick`).
  - forfeiture: `settleBookingForfeiture`.
- **Engine mutation** — `ledger.postings`, `finance.cashCents`,
  `scheduled[]`, `reputation.counterparties['contractor']`, notices.
- **Scheduler/Night caller** — `tick.ts#runTick` → finance/accounting system
  → `createLaborSystem` → `settleDueContractorBookings`.
- **Persisted state / invariants** — scheduled item validated; reputation
  validated by `assertReputation`; ledger chart includes
  `contractor_expense` (type `expense`).
- **Observation / alert** — `CONTRACTOR_BOOKING_SETTLED` notice with
  `recorded only — no grain moved; ...`; `CONTRACTOR_BOOKING_FORFEITED` notice
  with penalty and −3 standing.
- **Ledger / NAV** — `contractor_expense` debit; `cash` credit; NAV accounts
  for the expense (holding basis: cash already reduced) and the obligation
  before settlement.
- **Exact source symbols** — `postLedgerEntry`, `accountBalanceCents`,
  `scoreFarmRun`, `computeNav`, `outstandingObligationsCents`,
  `settleDueContractorBookings`, `settleBookingForfeiture`,
  `runTick`.

## Notes

- No separate receivable is created by a trucking booking, so a cancelled hire
  leaves no phantom delivery receivable.
- The chart-of-accounts `contractor_expense` entry has `type: 'expense'`, and
  `ledger.ts#validatePostingEntries` requires the entry to balance; the trucking
  path posts a balanced pair.
