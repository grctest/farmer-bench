# Stage 6 — Cost posting

**Verdict: WORKS-WITH-GAPS (central defect here).**
**Evidence: source-verified; runtime-probed: none** (fixed-seed dispatcher probe skipped).

## Design contract (committed-artifact)

`lat.md/scheduler.md#Scheduling loop`: `createSchedulerSystem` posts fuel/wear
costs from work-order burn, using the catalog-aware `dieselQuoteCentsPerL` with
shocks/macro before delivery and bulk pricing. `lat.md/machinery-labor.md#Inputs and upkeep`
repeats this via `postWorkOrderCosts`. `lat.md/finance.md#Ledger`: every posting
must balance; both `fuel` and `fuel_expense` are expense accounts
(`engine/ledger.ts#CHART_OF_ACCOUNTS`, :96–97).

## What works

`engine/scheduler/index.ts#postWorkOrderCosts` (:2127–2204), called from
`createSchedulerSystem` at :2570, computes:

- `dieselCentsPerL = dieselQuoteCentsPerL({catalogProduct, supplyShocks, market,
  yearIndex, day})` (:2135–2141) — catalog base with the 120c fallback, active
  fuel shocks and macro coupling (`engine/machinery.ts#dieselQuoteCentsPerL`,
  :1424–1455).
- `fuelCents = burnLitres × deliveredFuelPriceCentsPerL(burnLitres, dieselCentsPerL)`
  (:2150–2158; `engine/machinery.ts#deliveredFuelPriceCentsPerL`, :1378–1389)
  — **volume-derived, not a flat hourly charge**. Zero litres posts nothing
  (:2145–2149, :2198).
- Balanced postings through `applyEffects` (:2199–2203): `fuel` debit (+ `repairs`
  debit for wear) with either `inventory` credit (tank machine) or `cash` credit
  (no-tank machine), and wear credited to cash when a regime posting exists
  (:2166–2197).
- `engine/machinery.ts#fuelConsumptionPosting` (:1345–1375) is the single helper
  that builds the `fuel`/`inventory` legs and adds the quality uplift; the TMR
  path uses it with applied litres (`tools/registry/inputs.ts:1005–1010`).

## What is broken or missing for the agent

- **H1 — same litres expensed twice and `inventory` credited twice.**
  - Acquisition: `machinery-system.ts#deliverDueFuel` (:1156–1172) debits
    `inventory` and credits `prepaid_expenses` when the delivery arrives.
  - Refuel (yard): `tools/registry/machinery-logistics.ts#refuelToolEntry`
    (#consumeDiesel, :1430–1480) reduces physical lots, then posts
    `fuel_expense` **debit** / `inventory` **credit** (:1079–1097).
  - Refuel (pump): same handler posts `fuel_expense` debit / `cash` credit
    (:932–948) with **no** inventory debit for the fuel put in the tank.
  - Burn: `scheduler/index.ts#postWorkOrderCosts` (:2166–2197) posts `fuel`
    **debit** / `inventory` **credit** again for the same litres, and there is no
    machine-tank asset in `CHART_OF_ACCOUNTS` to receive the transfer
    (`engine/ledger.ts:80–119`).
  - Effect: two expense accounts (`fuel`, `fuel_expense`) carry the same cost and
    `inventory` is credited twice per litre (or credited with no matching debit
    for pump fuel). Balancing holds per posting, so `assertLedgerBalanced`
    (`lat.md/finance.md#Ledger`) cannot catch it; it is deterministic, so hashes
    do not flag it. Fuel cost visible to the agent through
    `get_financial_report(category='fuel'|'fuel_expense')` is roughly double the
    real card cost.
- **M1 — requested vs applied litres** (stage 3): `postWorkOrderCosts` is handed
  `burnLitres` from a fresh `workOrderFuelBurnL` call (`scheduler/index.ts:2556–2577`)
  while the physical draw is `appliedBurnL` (`machinery-system.ts:413–416`, :506–526).
- **M2 — tier re-derived at burn** (stage 7): `deliveredFuelPriceCentsPerL` picks a
  tier from the burn quantity, while acquisition priced a different quantity with
  `fuelDeliveryCostCents` (`fuel-pricing.ts:42–55`). The acquired lot's delivered
  price is not carried through consumption.
- **L4 — price-floor asymmetry.** `fuelDeliveryCostCents` floors the base with
  `Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` (`fuel-pricing.ts:52`), but
  `deliveredFuelPriceCentsPerL` uses `dieselCentsPerL` directly
  (`machinery.ts:1385–1388`). If `dieselQuoteCentsPerL` returns a catalog price
  below 120c, the quote posts more than the burn charges.

## Fix (summary; full fix in findings-and-fixes.md)

Choose one book. Recommended: refuel transfers `inventory` → a per-machine tank
asset (or expenses once to `fuel_expense` with no inventory leg), and burn debits
`fuel` from the tank with **no** `inventory` credit. Carry `appliedBurnL` and the
acquired lot's delivered price into the burn posting so M1/M2 close with H1.
