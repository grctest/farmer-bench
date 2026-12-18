# Stage 7 — Cancellation, penalties and failure modes

**Question:** is the 25 % cancellation term applied to the locked cost exactly once with −3 standing and no minted drainage/cash/crew-days, and do the failure paths fail specifically and recoverably?

**Verdict: Partial. Cancellation is correct and once-only; the settlement failure path in TDI-H1 charges for nothing, and the 25 % authority is duplicated (TDI-L2).**

## Evidence matrix

| Claim | Authority (exact symbol) | Evidence class | Result |
|---|---|---|---|
| Cancellation rate 25 % | `contractor-capacity.ts#CONTRACTOR_CANCELLATION_PCT = 0.25`; `coop-system.ts#CONTRACTOR_BOOKING_CANCELLATION_PCT = 0.25`; `task-assignments.ts#CONTRACTOR_SPEC_CANCELLATION_PCT = 0.25` | source-verified | Pass on value, drift on authority |
| Penalty is 25 % of locked cost | `cancel_contractor_booking` → `cancellationPenaltyFromCostCents(item.amountCents)` → `cancellationPenaltyCents(lockedCost, 1)`; `settleBookingForfeiture` uses `contractorBookingCancellationCents(item.amountCents)` | source-verified | Pass |
| Penalty helper is unambiguous | `cancellationPenaltyCents(rateCents, crewDays)` multiplies rate × crewDays × 25 %; correct only when called as (lockedCost, 1) | source-verified | **Fail (API smell) — TDI-L2** |
| −3 standing | `settleBookingForfeiture` → `adjustReputation(..., COUNTERPARTY.contractor, -3, reason, clock)` | source-verified | Pass |
| Booking removed, no drainage effect | `scheduled.filter(id !== item.id)`; no field write in the cancel path | source-verified | Pass |
| No cash or crew-days minted | ledger debits `contractor_expense`, credits `cash` for the penalty; removed item releases its crew-days | source-verified | Pass |
| Penalty paid once | item removed in the same state; no repeat path | source-verified | Pass |
| Insufficient cash is handled | cancel tool refuses `INSUFFICIENT_FUNDS` (enabling `borrow_operating_line`); a lapse instead posts an uncovered obligation via `postUncoveredObligation` so lapsing is not cheaper | source-verified | Pass |
| Week-38 exhaustion | `bookContractor` → `CONTRACTOR_UNAVAILABLE` + `nextAvailableWeek` + notice | source-verified | Pass |
| Missing field | `UNKNOWN_FIELD` before any mutation | source-verified | Pass |
| Wrong phase | dispatcher `PHASE_NOT_ALLOWED` (tool phase M/A/E) | source-verified | Pass |
| Below-quote rate | immediate: `VALIDATION_ERROR` with quote; booked non-tiling: `VALIDATION_ERROR`; booked tiling: silently ignored | source-verified | Partial |
| External labour disallowed | dispatcher `EXTERNAL_LABOR_DISABLED` for both `hire_contractor` and `cancel_contractor_booking`; `hire_contractor` is also hidden in `availableToolsForState` while `cancel_contractor_booking` remains visible (harmless: no booking can exist) | source-verified | Pass |
| Storm blowout before completion | a booking has no tile until settlement, so no blowout can occur on it before completion; after install, blowout/repair is real (stage 6) | source-verified | Pass by ordering |
| Frozen/already-tiled at settlement | charged anyway (see TDI-H1) | source-verified | **Fail — TDI-H1** |
| A `RangeError` can reach the agent | `contractorRate` throws at 0 % remaining, but every live caller guards (`max(1, …)`, `remaining > 0`, `availableCrewDays`); no unguarded live call was found | source-verified | Pass (by guard) |

## Full trace

1. **Cancel.** `cancel_contractor_booking` looks up `id === bookingId && kind === 'contractor_booking'`, else `UNKNOWN_BOOKING`. It computes `penalty = round(lockedCost × 0.25)`, refuses if cash is short, then calls `settleBookingForfeiture`.
2. **Forfeit.** `settleBookingForfeiture` posts `contractor_expense`/`cash` if affordable, otherwise `postUncoveredObligation` with once key `contractor_booking_forfeiture:<id>`; removes the item; emits `CONTRACTOR_BOOKING_FORFEITED`; applies −3 standing.
3. **Lapse.** `settleDueContractorBookings` expires bookings more than 7 days stale, past their written window, or after 3 deferrals, with the same forfeiture and a specific notice (`CONTRACTOR_BOOKING_EXPIRED` / `CONTRACTOR_BOOKING_WINDOW_MISSED`).
4. **Exhaustion.** A week with 0 % remaining returns the structured refusal; the handler also writes a `CONTRACTOR_UNAVAILABLE` notice (state change but no economic mutation).
5. **Recovery.** `nextAvailableWeek` is computed by `#nextAvailableWeekForService` (8 weeks, reputation-adjusted but not physical-capped) and the market tool shows the strip; rebooking is possible in a later week.

## Stage findings

- **TDI-H1 (High):** settlement can charge without an effect on a frozen/already-tiled field.
- **TDI-L2 (Low):** three 25 % constants and a two-argument helper whose units only work for one call shape.
