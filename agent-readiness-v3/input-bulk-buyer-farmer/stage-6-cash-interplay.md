# Stage 6 - Cash interplay

Intended behavior: a bulk buy should draw cash against a visible payable wall, and carrying inventory should have a credit cost, so buying early is a genuine cash-versus-carrying tradeoff. `lat.md/finance.md#Finance and capital#Ledger` requires balanced postings; `lat.md/finance.md#Finance and capital#Obligations, tax, and bankruptcy` says `get_upcoming_obligations` aggregates payables through `upcomingObligationItems`; `lat.md/finance.md#Finance and capital#Credit and debt` covers credit cost. The persona pays delivery where it beats stockout and respects the payable wall.

## What works now

- Every bulk buy is a real cash draw with an affordability gate: `placeInputOrder` checks `finance.cashCents < costCents` (`src/farmbench/engine/input-market.ts:687-696`) and posts `prepaid_expenses`/`cash` (`:768-780`); delivery moves the value into `inventory` and clears prepaid (`deliverDueInputOrders`, `:901-917`). Yard fuel does the same (`src/farmbench/tools/registry/machinery-logistics.ts:480-515`). Seed-1 probe: cash fell from 10,000,000c to 9,804,967c after several input and fuel orders.
- `get_upcoming_obligations` / `upcomingObligationItems` (`src/farmbench/engine/finance/obligations-night.ts:55`) is real and seed-1 probe returned the lease-rent item; the same items feed `Observation.cashFlow`.
- `credit.ts` has a full credit/interest model (ratings, operating lines, emergency micro-credit, `creditDecision` at `src/farmbench/engine/credit.ts:180`), so borrowing to finance a buy is reachable.

## What is broken or missing now

F-11 (MEDIUM): bulk buys are not payables. `PAYABLE_SCHEDULED_KINDS` (`src/farmbench/engine/finance/obligations-night.ts:46-50`) contains only `contractor_booking`, `lease_payment`, and `coop_capital_call`. `input_delivery` and `fuel_delivery` are excluded, and the orders are prepaid at purchase time. Therefore the payable wall never shows a bulk-buy obligation; there is no "buy now, pay on delivery" supplier-credit decision for this persona to manage.

F-10 (HIGH): there is no carrying cost of input or diesel inventory. `credit.ts` has no inventory-holding charge (grep for carry/holding/inventory cost returns only storage-cost helpers for grain, bees, and forage, not input sheds or yard diesel), and no Night finance pass debits interest or storage for held input lots. The only valuation consequence is in `scoring.ts`: inventory is counted at book value on the holding basis and takes a 15% haircut only under forced liquidation (`src/farmbench/engine/scoring.ts:325-356`). Holding bulk stock is therefore free apart from the cash opportunity cost, which the sim does not charge unless the agent separately borrows.

F-12 (LOW): `inputOrdersInTransitCents` (`src/farmbench/engine/input-market.ts:965`) is published but unused by observation, so prepaid exposure while goods are in transit is invisible.

## Exact fixes

1. Add a bounded Night carrying-cost pass (e.g. in `src/farmbench/engine/finance/obligations-night.ts` or a new `inventory-carry-night` module) that debits a provisional per-lot-per-day `carryingCostCents` for `input_delivery`-sourced lots and diesel lots, posting to `fuel_expense`/an input-expense account. Register it in `createFinanceSystem` with a new hash-ordered slot (golden review required).
2. If supplier credit is desired, make `input_delivery`/`fuel_delivery` optionally post-on-delivery and include them in `PAYABLE_SCHEDULED_KINDS` with supplier terms; otherwise document that all bulk inputs are prepaid and remove the payable-wall framing from persona guidance.
3. Surface `inputOrdersInTransitCents` in `Observation.cashFlow` (F-12).
