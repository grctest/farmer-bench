# Stage 9 — Settlement and ledger/NAV

Evidence class for this stage: **source-verified** only.

## Verdict

**Fully functional** (source-verified) for the contract mechanics. The locked cost is posted once to `contractor_expense`, the NAV treats the unscaled booking as an obligation from hire to settlement, and the stand/seed changes enter NAV through the normal asset components.

## Evidence matrix

| Check | Reality in current source | Basis |
|---|---|---|
| Debit `contractor_expense`, credit cash | `postLedgerEntry` on account `contractor_expense` (registered in `ledger.ts:95`) and `cash` (`coop-system.ts:1544-1562` for the booked settle; `hire-contractor.ts:1432-1450` for immediate use) | source-verified |
| Amount = `ratePerAcre × acres` | `lockedCostCents = Math.round(ratePerAcre * acres)` (`hire-contractor.ts:720`); booked settlement charges `item.amountCents` verbatim (`coop-system.ts:1542-1560`) | source-verified |
| Settled exactly once | scheduled item removed on settlement; `NOTICE-CONTRACTOR-BOOKING-<id>` once-key guard (`coop-system.ts:1224-1226`, `:1560-1565`); notice-id dedupe on replay | source-verified |
| Enabling plant does not charge a second contractor fee | `plant_field` only posts the seed expense (`registry-work-order-planting.ts:1750-1785`); `contractorBookingFieldEffect` returns state unchanged for plant/drill (`coop-system.ts:1085-1094`) | source-verified |
| Standing +2 once | `CONTRACTOR_BOOKING_SETTLE_STANDING = 2` (`contractor-terms.ts:11`); applied once in the settlement after the ledger post (`coop-system.ts:1565-1573`) | source-verified |
| NAV includes the expense | cash falls by the post; `contractor_expense` is an expense account; `computeNav` includes cash/inventory/growing crops (`scoring.ts:1004`, `:1050-1095`) | source-verified |
| Unsettled booking is a liability | `outstandingObligationsCents` adds every unsettled `contractor_booking`'s `amountCents` (`scoring.ts:1682-1690`) | source-verified |
| Seed/stand drawdown in NAV | seed consumption removes inventory before/at bind (`input-market.ts:1490+`); stand contributes `growingCrops` in `computeNav` (`scoring.ts:1004`) | source-verified |
| Survives next tick/year | ledger, inventory, cropStand and reputation are persisted in `FarmState`; `runTick` validates (`tick.ts:83-125`); invariant gate on night close (`facade.ts` endPhase default) | source-verified |
| Booking survives year boundary | `dueYearIndex` carried on the item and compared on absolute day (`coop-system.ts:1213-1222`); `bookedCrewDaysForWeek` filters on `dueYearIndex` (`hire-contractor.ts:123-137`); `contractorPoolCrewDays` uses `yearIndex` | source-verified |

## Trace

- Public tool: `hire_contractor` (creates booking), `plant_field` (creates bound plant order), `cancel_contractor_booking`.
- Engine mutation: `settleDueContractorBookings` → `settleBookingForfeiture` / charge branch (`coop-system.ts:1208-1580`).
- Night caller: `labor-system.ts:582-587` inside `createLaborSystem` (`systems.ts:272`).
- Ledger: `postLedgerEntry` (`ledger.ts`) / `accountBalanceCents`.
- Observation: cash/NAV, `contractor.bookings[]`, settlement notices.
- Scoring: `scoreFarmRun` (`scoring.ts:1408-1483`) → `computeNav` (holding and forced bases) and `outstandingObligationsCents`.

## Residual notes

- The prompt asks to verify the **enabling planting** does not charge a second contractor fee: confirmed. The seed expense is a separate (correct) line, debited to `seed`.
- Because the enabling order binds an owned planter (F-01), a farm that does own one will additionally pay the normal machine wear/hours on that owned implement on top of the contractor fee. That is a double-count cost, not a ledger error.
