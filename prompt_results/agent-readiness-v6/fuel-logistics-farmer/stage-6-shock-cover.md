# Stage 6 — Shock cover

**Verdict: partially functional.** Prices react to shocks everywhere; rationing is enforced at `order_input` and on already-scheduled deliveries, but not when `refuel` schedules fuel.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_supply_shocks`; shock data on `state.supplyShocks` | source-verified |
| Reachable | pass | read-only | source-verified |
| Executed | pass | `dieselQuoteCentsPerL` calls `activeSupplyShocks` + `supplyShockPriceMultiplier` (machinery.ts:1416-1424) | source-verified |
| Effective | partial | price multiplier is live for refuel, burn and `order_input`; `rationedSupplyQuantity` has callers only in `input-market.ts:735`, `market-input-quote.ts:150` and `supply-shocks.ts:456` | source-verified |
| Observable | partial | refuel returns the quoted price but not the rationing percentage; the shock pass can later ration a scheduled delivery and refund | source-verified |
| Settled/durable | pass | shock refund posts `cash` debit / `prepaid_expenses` credit (supply-shocks.ts:475-490) | source-verified |

## Trace

- Tool/action: `refuel`, `order_input`, `get_supply_shocks`.
- Handler: `refuelToolEntry` → `orderYardFuel`/`scheduleFuelDelivery`; `placeInputOrder` (input-market.ts).
- Engine mutation: scheduled quantity and amount can be reduced by the shock pass.
- Scheduler/Night: supply-shock sweep over `scheduled` (`supply-shocks.ts:428-465`), including `fuel_delivery`.
- Persisted state: shock records, scheduled quantities, refund ledger entries.
- Observation: shock start/end notices; refund posting memo.
- Ledger/NAV: refund restores cash and reduces prepaid expense.
- Exact symbols: `supplyShockPriceMultiplier` (supply-shocks.ts:113), `rationedSupplyQuantity` (202).

## Notes

- FL-2 (still-open F2): at order time, `scheduleFuelDelivery` never calls `rationedSupplyQuantity`, so a user can prepay for litres the shock would ration; `placeInputOrder` refuses/rations up front instead. The post-order sweep is a partial backstop, not parity: it refunds later and can still deliver an undrawable lot (FL-1).
