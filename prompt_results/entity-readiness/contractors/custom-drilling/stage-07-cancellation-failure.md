# Stage 7 - Cancellation, penalties and failure modes

Verdict: **Partially functional** (the penalty term itself is correct, but it is charged on used work and can be the only cost of a completed drilling).

## Evidence matrix

| Gate | Trace | Evidence |
|---|---|---|
| 25% constant | `CONTRACTOR_CANCELLATION_PCT = 0.25`, echoed on the hire response | source-verified: `src/farmbench/engine/contractor-capacity.ts:102`; `hire-contractor.ts:693-699` |
| Penalty formula | `cancellationPenaltyCents(rate, crewDays) = round(rate * crewDays * 0.25)`; the live paths use `cancellationPenaltyFromCostCents(lockedCost) = round(lockedCost * 0.25)` | source-verified: `contractor-capacity.ts:456-478`; `src/farmbench/engine/coop-system.ts:568-572` |
| Cancel tool | `cancel_contractor_booking` finds the booking, refuses `UNKNOWN_BOOKING`, refuses `INSUFFICIENT_FUNDS` when cash < penalty, then settles forfeiture | source-verified: `src/farmbench/tools/registry/machinery.ts:1990-2044` |
| -3 standing | `settleBookingForfeiture` calls `adjustReputation(..., COUNTERPARTY.contractor, -3, ...)` | source-verified: `coop-system.ts:607-639` |
| No stand/cash/crew minted | the booking item is removed, only the penalty is posted to `contractor_expense`/cash | source-verified: `coop-system.ts:592-620` |
| Peak exhaustion | `CONTRACTOR_UNAVAILABLE` with `nextAvailableWeek`; no cash posted | source-verified: `hire-contractor.ts:550-566` |
| Missing field | `UNKNOWN_FIELD` | source-verified: `hire-contractor.ts:277-280` |
| Wrong phase | dispatcher phase lock (tool phase `M/A/E`) | source-verified: `hire-contractor.ts:190-200`; `lat.md/tool-domains.md:15` |
| Below-quote rate | `VALIDATION_ERROR` | source-verified: `hire-contractor.ts:572-590` |
| Immediate use without `plant_field` | `ENABLING_TOOL_REQUIRED` | source-verified: `hire-contractor.ts:250-276` |
| No seed / cold soil | `INSUFFICIENT_INVENTORY` / `COLD_SEEDBED_ZERO_YIELD` from `plant_field` | source-verified: `src/farmbench/tools/registry-work-order-planting.ts:1394-1410,1553` |
| External labour disallowed | tool hidden and `EXTERNAL_LABOR_DISABLED` at the dispatcher | source-verified: `src/farmbench/tools/registry.ts:971-973`; `src/farmbench/runner/dispatcher.ts:1116-1127` |
| Harness-survivable RangeError | no `RangeError` on the normal book/cancel path; `contractorRate`/`bookContractor` throw only for invalid helper inputs (0% remaining, non-positive crew-days), which the tool guards first | source-verified: `src/farmbench/engine/commercial-helpers.ts:20-22`; `contractor-capacity.ts:354-365` |
| Cancel after the drilling completed | no guard on completed bound plant orders: the 25% penalty is charged and the stand is kept | source-verified: `machinery.ts:2000-2043`; `coop-system.ts:792-806` (DRL-02) |
| Forfeiture after the drilling completed | stale/window/cash paths call `settleBookingForfeiture` even when a completed plant order exists | source-verified: `coop-system.ts:987-1040,1168-1189` (DRL-03) |
| Rebooking after a cancelled/failed plant order | `BOOKING_ALREADY_USED` is permanent for that id | source-verified: `registry-work-order-planting.ts:233-247` (DRL-04) |

## Notes

- Cancelling an *unused* booking behaves as documented: 25% of locked cost, -3 standing, booking removed, notice emitted.
- Cancelling a *used* booking is the defect: the drilling stand is already established by the completed `plant_field` order, but the full locked cost is never posted.
- The same holds when settlement cannot occur (cash shortfall, stale booking, written window missed): the forfeiture path applies the 25% penalty rather than the full cost of delivered work.
- No path was found that mints cash or throws out of the dispatcher for a valid request.
