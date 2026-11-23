# Stage 6 — Cost posting

## Question

Does `runScheduler` post fuel cost tied to litres burned and delivered price, or a flat hourly charge?

## Intended contract (docs)

`lat.md/scheduler.md#Scheduling loop` (line 35) says `createSchedulerSystem` wraps `runScheduler` and "posts fuel and wear ledger costs, gates crop completion". `lat.md/machinery-labor.md#Fuel and logistics` (lines 15–17) frames burn, bulk tiers and delivery cost as the operating-expense path. `lat.md/finance.md#Finance and capital#Ledger` (lines 7–11) requires balanced postings against a fixed chart of accounts (`fuel` and `fuel_expense` both exist at `src/farmbench/engine/ledger.ts:86-87`).

## What works

- The posting is live and balanced. `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:930-971` posts a `fuel` debit, a `repairs` debit (wear) and an offsetting `cash` credit through `applyEffects`.
- Seed-1 probe on a progressed till order: `POST-000011 "WO-001 costs"` → `fuel` debit 6,625¢, `repairs` debit 552¢, `cash` credit 7,177¢. On the unrefueled run: 6,597¢ + 550¢ → 7,147¢, then 6,000¢ + 500¢ → 6,500¢.
- Supply shocks can scale the posted cost: `supplyShockPriceMultiplier(state.supplyShocks?.records, 'fuel', 'diesel')` at `src/farmbench/engine/scheduler/index.ts:938-942`.

## What is broken or missing for an AI agent

- **The formula is a flat hourly charge, not litres × price.** `src/farmbench/engine/scheduler/index.ts:1158` sets `fuelLitresValue = progressed.hours * 12 * tillageFactor`, and `postWorkOrderCosts` at line 945 posts `round(fuelLitresValue * 100 * fuelMultiplier)`. 100¢/L is hard-coded and is not `DIESEL_PRICE_CENTS_PER_L + FUEL_DELIVERY_FEE_CENTS_PER_L` (120 + 15 = 135¢/L) or the discounted 128.25¢/L. The 12 L/h rate is also not the catalog `fuel_l_per_hour` used by `machineFuelBurnL`.
- **No link to the physical tank delta.** In the refueled probe, the tank fell 70 L → 0 while only 6,625¢ was posted (66.25 L-equivalent). In the 4 L probe, 4 L was physically burned while 6,597¢ was posted. With no tank at all, 12,597¢ was posted for 0 L physically burned. Cost and fuel state are independent ledgers.
- **Bulk discount and delivery fee never reach the operating posting.** The 5% tier reduces the yard order to 128,250¢ (stage 2), but the scheduler keeps charging 100¢/L for every progressed hour, so careful bulk buying cannot lower the per-hour cost the agent is scored on.
- **`fuel` vs `fuel_expense` split is not explained to the agent.** Work costs post to `fuel` (scheduler), refuels post to `fuel_expense` (machinery-logistics.ts:253-262,347-363), deliveries to `prepaid_expenses`/`inventory`. Neither `get_machinery_status` nor `buildObservation` presents these postings before work is committed.

## Fix

1. Give the machinery tick and the scheduler one burn source: export a per-progress fuel quantity from `src/farmbench/engine/machinery-system.ts#createMachinerySystem` (or compute it in a shared helper from `machineFuelBurnL`, catalog `fuel_l_per_hour`, uplift and `tillagePolicyFor`) and pass those litres to `postWorkOrderCosts` instead of `progressed.hours * 12` (`src/farmbench/engine/scheduler/index.ts:1158`).
2. Price those litres from delivered cost: use `fuelDeliveryCostCents(litres) / litres` (or the consumed lot value from `consumeDiesel`) instead of the hard-coded 100 at line 945, so bulk tiers and the 15¢/L fee reach the ledger.
3. Emit a compact `fuelPostings` view (last `fuel`/`fuel_expense`/`prepaid_expenses` postings with memo, litres and price) in `buildObservation` and/or a read-only tool, so the agent sees cost basis before committing work.

## Evidence citations

`src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts:930-971`, `#createSchedulerSystem:980-1209`, flat formula at `:1158`; `src/farmbench/engine/ledger.ts:86-87`; `src/farmbench/engine/machinery.ts#DIESEL_PRICE_CENTS_PER_L:588`, `#FUEL_DELIVERY_FEE_CENTS_PER_L:590`; `src/farmbench/tools/registry/machinery-logistics.ts:247-263,346-365`; probes `fuel-probe.out2.json` fields `stage3.fuelLedgerPosts`, `stage3.tankAfter`, `stage45.unrefueled.fuelLedgerPosts`; `fuel-probe2.out.json` field `year.ledger` (`fuelDebitCents: 49797`, `fuelExpenseDebitCents: 67200`).
