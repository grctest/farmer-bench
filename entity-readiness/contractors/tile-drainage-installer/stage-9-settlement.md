# Stage 9 — Settlement and ledger/NAV

Verdict: **Fully functional for cash settlement; partially functional for durable field value.** Evidence class: **source-verified**.

## Evidence matrix

| Claim | Source symbol / file:line | Evidence class | Result |
|---|---|---|---|
| `postLedgerEntry` debits `contractor_expense`, credits `cash` once | immediate `machinery.ts:1317–1329`; deferred `coop-system.ts:480–492`; `ledger.ts#postLedgerEntry` 132–187 | source-verified | pass |
| Work-order completion does not charge a second time | `applyFieldOperationCompletion` (`crop-operations.ts:1000–1180`) contains no ledger post; settlement posts once at `coop-system.ts:480` | source-verified | pass |
| Amount = `ratePerAcre × acres` | `machinery.ts:1130` (future), `1213` (immediate); settlement uses stored `item.amountCents` (`coop-system.ts:419, 488`) | source-verified | pass |
| `scoreFarmRun` counts expense and durable field-value change | NAV folds `accountBalanceCents` per account (`scoring.ts#defaultPricers` 148–156) and a `structures` bucket (163); `scoreFarmRun` 813 | source-verified | pass for cash; **field value absent** for `tiling` (`TDI-C1`) |
| +2 honouring applied once | immediate `machinery.ts:1392–1406`; **not** applied in `coop-system.ts:402–515` | source-verified | **fail for booked path (`TDI-H2`)** |
| Booking, drainage state, expense, reputation survive next tick/year | booking until due (`coop-system.ts:408–414`), deferral cap 3 + expiry 7 days (425–447), ledger persistence, reputation seam | source-verified | pass for booking/expense/reputation; **no drainage state from hire** |
| Invariants survive posting | `assertLedgerBalanced`/`assertStateInvariants` run per tick (`tick.ts#runTick`); `ledger.ts:155–159` rejects unbalanced; `402` requires positive integer | source-verified | pass |

## Full trace

- **Public tool/action + exact schema:** `hire_contractor`, `cancel_contractor_booking`, `end_phase` (triggers Night), `get_observation`.
- **Registration / availability predicate:** stages 4/7.
- **Handler:** `machinery.ts:1317–1406` (immediate), `coop-system.ts:402–515` (deferred), `machinery.ts:1459–1492` (cancellation).
- **Engine mutation:** ledger journal append; `state.finance.cashCents` set from `accountBalanceCents(ledger,'cash')` (`machinery.ts:1397`, `coop-system.ts:498`); `scheduled` item removed (`coop-system.ts:500`); `notices` gets `CONTRACTOR_BOOKING_SETTLED` (501–511).
- **Scheduler/Night caller:** `labor-system.ts#runNightDomainPasses` 606–611 inside the labor TickSystem (`labor-system.ts:623–`), which runs only after the scheduler in `tick.ts#CANONICAL_SYSTEM_ORDER`.
- **Persisted state + invariants:** ledger postings carry canonical ids `POST-000xxx` (`ledger.ts:181–187`); `assertSafeInteger` on account totals (176–177); `validateEntries` 389–407. `settleDueContractorBookings` guards idempotency by `NOTICE-CONTRACTOR-BOOKING-${item.id}` (`coop-system.ts:417–418`) and removes the item after settle (500).
- **Observation / alert:** `CONTRACTOR_BOOKING_SETTLED` / `DEFERRED` / `EXPIRED` notices (`coop-system.ts:434–511`); observation contractor block shows booking + amount (`observe-views.ts:2372–2384`).
- **Ledger / NAV settlement:** debit `contractor_expense` / credit `cash`; cash reduces NAV; no `structures` credit for a hire (contrast `install_tile` `field-work.ts:923–935`). `scoreFarmRun` includes all ledger accounts.
- **Exact source symbols:** `machinery.ts:1317–1406, 1459–1492`; `coop-system.ts:402–515`; `ledger.ts:132–187, 389–407`; `scoring.ts:148–156, 163, 813, 1020–1021`; `tick.ts#runTick`, `labor-system.ts:606–611`.
- **Evidence class:** source-verified; runtime not re-probed.

## Gates

Exposed **pass** · Reachable **pass** · Executed **pass** · Effective **pass for cash** · Observable+recoverable **pass** · **Settled+durable partial (`TDI-H2`, `TDI-C1`)** · Repeatable+economical **pass**.

Findings: `TDI-H2` (High), `TDI-C1` (Critical).
