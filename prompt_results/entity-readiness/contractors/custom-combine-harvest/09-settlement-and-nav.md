# Stage 9 - Settlement, ledger and NAV

**Claim under test:** `postLedgerEntry` debits `contractor_expense` and credits cash exactly once at the locked rate x acres; completion posts no second charge; `scoreFarmRun` counts the expense and delivered grain; +2 honouring applies once; and the crop/expense survive the next tick and year boundary.

## Verdict: Fully functional (Low `CH-10`)

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Immediate posting | `src/farmbench/tools/registry/machinery/hire-contractor.ts:1088-1100` | source-verified | Pass - `contractor_expense` debit / `cash` credit at `costCents` |
| Locked cost is rate x acres | `src/farmbench/tools/registry/machinery/hire-contractor.ts:605,764` | source-verified | Pass - `Math.round(ratePerAcre * acres)` |
| Booked posting | `src/farmbench/engine/coop-system.ts:1239-1251` | source-verified | Pass |
| Exactly once | `src/farmbench/engine/coop-system.ts:982-984` notice-id guard plus item removal `:1260-1262` | source-verified | Pass |
| No second charge at completion | Only `settleDueContractorBookings` posts for booked work; the harvest completion itself does not touch the ledger | source-verified | Pass |
| +2 once | `src/farmbench/tools/registry/machinery/hire-contractor.ts:1139-1153`; `src/farmbench/engine/coop-system.ts:1252-1279` | source-verified | Pass |
| Expense in NAV | `src/farmbench/engine/scoring.ts:1320-1377` (cash is a NAV component through `collectRawSums` `:806-880`) | source-verified | Pass - expense lowers cash |
| Delivered grain in NAV | `src/farmbench/engine/scoring.ts:806-812` (inventory lot values) | source-verified | Pass |
| Persisted work order for booked job | `src/farmbench/engine/coop-system.ts:1159-1166` applies harvest but appends no order; only notice `:1263-1272` | source-verified | Gap - audit trail is thinner (`CH-10`, Low) |
| Year-boundary durability | Booking item carries `dueYearIndex` (`hire-contractor.ts:606,635`); inventory and reputation are ordinary state | source-verified | Pass structurally |

## Trace

- **Public tool/action.** `hire_contractor`; settlement is internal.
- **Registration and availability.** As stage 1.
- **Handler.** Immediate posts after the effect; booked settlement posts at Night.
- **Engine mutation.** Ledger, cash, scheduled removal, reputation, harvest inventory.
- **Scheduler/Night caller.** `settleDueContractorBookings` from `runNightDomainPasses`.
- **Persisted state and invariants.** Balanced ledger entries; cash equals the ledger balance (`accountBalanceCents`).
- **Observation and alerts.** `CONTRACTOR_BOOKING_SETTLED` notice with the cost.
- **Ledger/NAV.** One `contractor_expense` debit per job; grain enters inventory at its valued cost.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-10` (Low): the booked settlement leaves no work order record; a bookmark by booking id is the only trace after the item is removed.
