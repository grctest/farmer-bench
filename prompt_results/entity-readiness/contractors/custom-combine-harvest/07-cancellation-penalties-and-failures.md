# Stage 7 - Cancellation, penalties and failure modes

**Claim under test:** the 25% cancellation term and `-3` standing are charged exactly once, no grain/cash/crew-days are minted, and every guard fails specifically and non-destructively with a retry or rebooking path.

## Verdict: Fully functional

The direct cancellation path and the Night forfeiture path are one-shot and specific, with one Medium caveat: an unaffordable forfeiture removes the booking and costs standing but posts no penalty (`CH-08`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| 25% term | `src/farmbench/engine/contractor-capacity.ts:102,456-467` | source-verified | Pass - `round(rate * crewDays * 0.25)` |
| Shared alias | `src/farmbench/engine/coop-system.ts:559-572` | source-verified | Pass - one literal, documented sync |
| Cancel tool | `src/farmbench/tools/registry/machinery.ts:1991-2045` | source-verified | Pass - `UNKNOWN_BOOKING` for absent id |
| Cancel requires penalty cash | `src/farmbench/tools/registry/machinery.ts:2015-2024` | source-verified | Pass - `INSUFFICIENT_FUNDS` with enabling tool |
| Forfeiture posts once | `src/farmbench/engine/coop-system.ts:582-640` | source-verified | Pass - item removed and notice id derived from booking id |
| -3 standing on forfeiture | `src/farmbench/engine/coop-system.ts:609-638` | source-verified | Pass |
| Unaffordable forfeiture | `src/farmbench/engine/coop-system.ts:591-618` | source-verified | Gap - no cash posted, no receivable, standing still lost (`CH-08`) |
| No grain/crew-day mint | `src/farmbench/engine/coop-system.ts:582-640`; `src/farmbench/tools/registry/machinery.ts:1991-2045` | source-verified | Pass - only ledger/cash/scheduled/notices/standing change |
| Expiry path | `src/farmbench/engine/coop-system.ts:989-1044` | source-verified | Pass - stale > 7 days or past window |
| Unavailable week | `src/farmbench/engine/contractor-capacity.ts:396-431`; `hire-contractor.ts:550-571,713-734` | source-verified | Pass - specific code plus next week |
| Missing field | `src/farmbench/tools/registry/machinery/hire-contractor.ts:277-280` | source-verified | Pass |
| Wrong phase | dispatcher phase lock `src/farmbench/runner/dispatcher.ts:1100-1114` | source-verified | Pass |
| Below-quote rate | `src/farmbench/tools/registry/machinery/hire-contractor.ts:578-593,742-763` | source-verified | Pass |
| Immature stand | `src/farmbench/tools/registry/machinery/hire-contractor.ts:833-847`; Night defer `src/farmbench/engine/coop-system.ts:1140-1157` | source-verified | Pass - no charge |
| External labour disallowed | `src/farmbench/tools/registry.ts:971-973`; `src/farmbench/runner/dispatcher.ts:1118-1128` | source-verified | Pass - tool hidden and call refused |
| Harness-survivable RangeError | `src/farmbench/engine/commercial-helpers.ts:20-22` guarded at `contractor-capacity.ts:338-341` | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor`, `cancel_contractor_booking`.
- **Registration and availability.** `M/A/E`, external-labour gate.
- **Handler.** Cancel reads the scheduled item, prices the penalty from `amountCents`, checks cash, then `settleBookingForfeiture`.
- **Engine mutation.** Ledger debit `contractor_expense` / credit `cash`; scheduled item removed; notice; reputation -3.
- **Scheduler/Night caller.** Expiry and window-missed forfeitures run inside `settleDueContractorBookings`.
- **Persisted state and invariants.** No negative cash is written; the booking is always removed.
- **Observation and alerts.** `CONTRACTOR_BOOKING_FORFEITED` / `CONTRACTOR_BOOKING_EXPIRED` / `CONTRACTOR_BOOKING_WINDOW_MISSED` notices with the penalty; the forfeiture alert's enabling tool is `spray_field` for all services (`CH-11`).
- **Ledger/NAV.** One balanced entry; see `CH-08` for the unaffordable case.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `CH-08` (Medium): see [findings-and-fixes.md](findings-and-fixes.md).
