# 9. Settlement and ledger/NAV

## Scope

Verify `postLedgerEntry` debits `contractor_expense` and credits cash once at `ratePerAcre × acres`; the separate delivery path posts its own freight/receivable once and never double-charges the hire; `scoreFarmRun` counts the expense and any real inventory change in NAV; +2 honouring applies once; and the booking record, expense and delivered grain persist across a tick/year boundary.

## Trace

| Gate | Trace | Evidence | Result |
|---|---|---|---|
| **Exposed** | Ledger account `contractor_expense` is in `CHART_OF_ACCOUNTS`; `postLedgerEntry` requires balanced entries; `scoreFarmRun` and `computeNav` include cash and pending contractor booking obligations. | `src/farmbench/engine/ledger.ts:64-96,150`; `scoring.ts:1141,1408,1671-1698` | source-verified |
| **Reachable** | Immediate hire posts the expense in-handler; booked hire is settled by `settleDueContractorBookings` in the Night pass sequence. `runTick` calls the systems and invariant hub. | `hire-contractor.ts:1444-1450`; `labor-system.ts:582-586`; `coop-system.ts:1208-1588`; `tick.ts:83-137` | source-verified |
| **Executed** | Probe: booked hauling 28,000c settled at Night with `contractor_expense` delta +28,000c (one settlement posting); standing +2; booking removed; notice text explicitly says recorded-only/no grain moved. Immediate hire posted one balanced contractor expense/cash entry for 28,000c. | probe `nightSettlement`, `immediateHaul` | runtime-probed |
| **Effective** | Night settlement uses `item.amountCents` (locked cost) as the cost; no field effect for recorded-only. Pending booking is counted as a NAV obligation from hire time (committed regression CH-03, not executed here). Separate delivery path (`applyHaulWorkOrder`, `schedule_delivery`, `settle_elevator`) posts freight/handling/tickets independently. | `coop-system.ts:1546-1586`; `scoring.ts:1682-1698`; `crop-haul.ts:467-535` | source-verified + runtime-probed |
| **Observable & recoverable** | `CONTRACTOR_BOOKING_SETTLED` notice carries cost and recorded-only next step; the observation shows locked cost, standing deltas and cancellation penalty; settlement removes the booking so a replay sees no duplicate. | `coop-system.ts:1570-1586`; probe `nightSettlement` | runtime-probed |
| **Settled & durable** | Ledger posting uses a monotonic posting sequence; scheduled booking is removed only after the balanced post; future-year bookings use `dueYearIndex` in the absolute-day settlement filter. Probe confirms post and booking removal. Year-boundary durability was not runtime-probed. | `coop-system.ts:1209-1230,1545-1569`; `ledger.ts:150-220` | source-verified + runtime-probed |
| **Repeatable & economical** | Expense posts once on immediate and once on Night settlement; no double-charge between the hire and the true delivery path. Profit/NAV impact is the cash expense; no grain value is invented. Full 365-day and year-boundary accounting remains unprobed. | probe `nightSettlement`; `scoring.ts` | runtime-probed + source-verified |

## Evidence matrix

| Claim | Exact source symbol | Evidence class | Outcome |
|---|---|---|---|
| Debit `contractor_expense`, credit `cash` | `postLedgerEntry`, `settleDueContractorBookings` lines 1546-1558 | source-verified + runtime-probed | pass |
| Cost = `ratePerAcre × acres` once | `lockedCostCents`; `item.amountCents` | source-verified + runtime-probed | pass |
| +2 honouring once at settlement | `CONTRACTOR_BOOKING_SETTLE_STANDING`; probe | runtime-probed | pass |
| Pending booking is NAV liability | `outstandingObligationsCents` lines 1682-1698 | source-verified | pass |
| Delivery path has separate freight/receivable | `applyHaulWorkOrder`, `schedule_delivery`/`haul_load` | source-verified | pass |
| Booking survives tick/year until settlement | scheduled item, absolute-day filter | source-verified | pass (year boundary not probed) |

## Findings

No open settlement finding. **F-03/F-04** affect quote/capacity, not the ledger posting itself.

## Stage verdict

**Fully functional.** The recorded-only cost posts once and balanced, the honouring standing is applied once, pending bookings are counted as obligations, and the separate delivery path owns its own freight/receivable and inventory movements. Full-year durability is source-verified, not runtime-probed.

