# Stage 6 — Cash interplay

Verdict: **partially functional**
Evidence: source-verified.

## Question
Do prepaid inputs, the payable wall, operating-line interest and real inventory carrying cost connect?

## Trace

| Element | Value |
|---|---|
| Prepaid inputs | `src/farmbench/engine/input-market.ts#placeInputOrder` posts `prepaid_expenses`/`cash`; `#inputOrdersInTransitCents` exposes the balance |
| Payable wall | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` over `#PAYABLE_SCHEDULED_KINDS`; `get_upcoming_obligations` tool and `Observation.cashFlow` |
| Operating-line interest | `src/farmbench/engine/finance.ts#accrueInterest`; Night `src/farmbench/engine/finance/lending-night.ts#interestAccrualNight` uses `src/farmbench/engine/credit.ts#DEFAULT_PRIME_PCT` + rating spread |
| Credit | `src/farmbench/engine/credit.ts#creditDecision`, `#creditRatePct` |
| Inventory carrying cost | `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY` 0.0001, `#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT` 100,000, charged by `#inventoryCarryChargeNight` only while a supply shock is active, wired in `createFinanceSystem` (line 188) |
| Capacity | `src/farmbench/engine/scheduler/capacity.ts#capacityResourcesForState` |
| Persisted state | ledger balances, scheduled items |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass for interest and carry; Observable **partial**; Settled pass; Repeatable pass.

## Gaps
- The carrying charge exists (IB-02 resolved) but is conditional on an active supply shock; there is no generic storage cost for a bulk-bought inventory in a quiet market.
- `input_delivery` is not on the payable wall (IB-3/F-07), so planned prepaid outlays are not part of the forward cash forecast; only already-posted cash and the transit readout show them.
