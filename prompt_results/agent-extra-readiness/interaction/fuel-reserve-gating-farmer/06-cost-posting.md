# 06 — Cost posting

**Stage goal:** `runScheduler` posts fuel cost tied to litres burned and
delivered price, and the suspected double-expense is absent.

## Verdict: cost is litre/price tied, and it is not double-booked

`postWorkOrderCosts` (`scheduler/index.ts:2152`, called at `:2587`) is explicit
about the tank regime:

- `onBoardTank = machine !== undefined && machine.fuelTankL !== undefined`.
- For an on-board-tank machine it posts **wear only** (`repairs` debit / `cash`
  credit): the fuel was already expensed when the yard fuel was drawn into the
  tank (see the chain below), so charging the burn again would double-book the
  expense and inventory credit.
- For a tankless machine it prices `burnLitres × deliveredFuelPriceCentsPerL(
  burnLitres, dieselQuoteCentsPerL(...))` and posts `fuel` debit / `cash` credit.
  That is a litre/price formula, not a flat hourly charge.

### The full ledger chain (`probe-04`, seed 1)

| Step | Posting | Accounts |
|---|---|---|
| Order 300 L yard fuel (day 1) | 40500 c | debit `prepaid_expenses`, credit `cash` |
| Delivery arrives (day 2 morning) | 40500 c | debit `inventory`, credit `prepaid_expenses` |
| Refuel tractor 100 L from yard | 12000 c (100 × 120 c/L FIFO book value) | debit `fuel_expense`, credit `inventory` |
| Till work tick draws 77.66 L from tank | 422 c wear only | debit `repairs`, credit `cash` — **no fuel posting** |

So the cost is recognised once: at the yard purchase (cash), carried as an asset
(`inventory`), expensed when it enters the machine (`fuel_expense`), and the
physical burn consumes the tank without a second ledger entry. `probe-04`
shows `fuel_expense` debits 12000 c, `fuel` debits 0 c, and `postingsAfterBurn`
contains only `repairs`/`cash` plus unrelated coop bedding.

`fuelDeliveryCostCents` is the exact price for every path checked:
- `300 L × 135 = 40500` (`probe-04`),
- `100 L × 135 = 13500`, `500 L → 66150`, `1000 L → 128250` (`probe-02`).

`get_financial_report` reports the settlement under `byAccount` as
`{accountId: 'fuel_expense', name: 'Fuel expense', amountCents: 12000}`
(`probe-04`), so the expense is reachable by an agent.

## What is broken or missing

- **F3 — fuel cost is split across two expense accounts.** The chart has both
  `fuel` (`ledger.ts:96`) and `fuel_expense` (`ledger.ts:97`). Yard refuel, pump
  refuel, drying, power and automation use `fuel_expense`; tankless work-order
  burn (`postWorkOrderCosts`, `scheduler/index.ts:2198`) and tank-leak cleanup
  (`fuel-pricing.ts:postFuelTankLeakCostOnce`, cleanup leg) use `fuel`. In the
  standard on-board tank run `fuel` is always 0 (`probe-04`), so a report that
  aggregates one account misses the other; an agent asking for `category: 'fuel'`
  or `'fuel_expense'` sees halves.
- **F7 — TMR-mixer burn credits `inventory` without drawing a diesel lot.**
  `fuelConsumptionPosting` (`machinery.ts:1420`, called from `inputs.ts:1005`)
  emits `fuel` debit / `inventory` credit, but the TMR mix path only removes
  ration-component lots from state — no diesel lot is drawn. The `inventory`
  account diverges from the sum of lot values by the burn value.
- **F2 — the delivery fee is re-charged on tankless burn.** `postWorkOrderCosts`
  uses `deliveredFuelPriceCentsPerL(burnLitres, dieselCentsPerL)`, which adds
  the 15 c/L delivery fee and computes the bulk tier from the *tiny per-order
  burn volume*. The fuel that is actually burnt was already bought and paid for
  at delivery; charging the fee again at burn double-counts the delivery leg
  (low impact because the bulk tier on a small volume is 0%).
- On-board tank machines never post a `fuel` cost at burn, so an agent looking
  for a per-litre debit at the work tick will see only wear. That is correct
  accounting but the docs' "runScheduler posts fuel and wear ledger costs"
  (`lat.md/scheduler.md#Scheduling loop`) reads as if every order posts fuel.
  Worth a clarifying sentence.

## Fixes

- Add the missing chart note or collapse the accounts: change
  `postWorkOrderCosts` (`scheduler/index.ts:2198`) and
  `fuelConsumptionPosting` (`machinery.ts:1420`) to debit `fuel_expense`, so all
  fuel spend lands in one P&L account (or add a `fuel`→`fuel_expense` roll-up in
  `get_financial_report`). See F3.
- In `inputs.ts` TMR path, draw the burn litres from the diesel lot (FIFO) — or
  post `fuel` debit / `cash` credit like pump refuel — instead of crediting
  `inventory` without a lot move. See F7.
- For tankless burn, price at the actual `dieselQuoteCentsPerL` (without the
  delivery fee repeated) or at the delivered cost of the last purchase. See F2
  in [findings-and-fixes.md](findings-and-fixes.md).
- Fix the doc wording at `lat.md/scheduler.md:61` so it says the scheduler posts
  wear for on-board-tank machines and fuel only for tankless machines.

## Evidence

- `probes/probe-04-cost-posting.seed1.out` (`scenarioA_burnPosting`,
  `scenarioB_fullChain.fuelLedger`, `fuelPostings`,
  `financialReportExpenseRows`).
- `probes/probe-02-quote-delivery.seed1.out` (pump vs yard posting).
- `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts`,
  `src/farmbench/engine/machinery.ts#fuelConsumptionPosting`,
  `src/farmbench/engine/ledger.ts:96-97`.
