# Findings and fixes - fuel-logistics farmer

Severity-ranked from a fresh seed-1 audit of the current tree. All findings are NEW: this is prompt 82 with no v1 or v2 `fuel-logistics-farmer` folder. No FIXED statuses are claimed here. F-04 and F-07 corroborate still-open cross-persona items recorded in `lat.md/agent-readiness.md`; the three related `input-bulk-buyer-farmer` fuel findings (their F-04/F-05/F-06) were re-derived independently.

## F-01 - CRITICAL (NEW) - Duplicate fuel-delivery ids crash the run on a second order in the same tick

**Symptom (probe-confirmed).** `refuel {litres:400}` then `refuel {litres:500}` in one phase both returned OK, both created scheduled id `FUEL-YARD-0`, and the next `end_phase` threw `state contains duplicate scheduled item IDs` from `assertUnique` at `src/farmbench/engine/state/invariants.ts:844` via `assertStateInvariants`.

**Root cause.** `src/farmbench/tools/registry/machinery-logistics.ts:478`:
`const id = \`FUEL-${machineId}-${state.clock.ticks}\`;`
The id mixes only the source machine and the tick, so any second order in the same tick collides. The same helper is used by the yard-order path (`:530-578`) and the refuel-shortfall path (`:373-377`).

**Fix.**
1. Generate a run-unique id: use a core `createId` value or append a monotonic sequence derived from `state.scheduled` (count existing `FUEL-` ids) at `machinery-logistics.ts:478`.
2. Assert uniqueness before appending at `:501-515`, returning a retriable result code if a collision is detected rather than writing invalid state.
3. Add a regression test that places two `refuel` orders in one round and asserts both scheduled items survive the next tick (this is the canonical "buy several tier loads in one phase" persona action).

## F-02 - HIGH (NEW) - Two unreconciled fuel cost tracks; bulk rebate cannot lower work-order fuel cost

**Evidence.** `src/farmbench/engine/scheduler/index.ts:929-962` posts `fuel` debit + `cash` credit of `Math.max(1, Math.round(fuelLitresValue * 100))` at `:937`, with `fuelLitresValue = progressed.hours * 12 * tillageFactor` at `:1149` -- a flat $12/h independent of tank state, diesel price, or bulk tier. Separately, `src/farmbench/tools/registry/machinery-logistics.ts:246-262` and `:326-365` post `fuel_expense` on pump/yard refuel, and `src/farmbench/engine/machinery-system.ts:98-108,158-168` draws the physical tank. `src/farmbench/engine/ledger.ts:86-87` defines both `fuel` and `fuel_expense` expense accounts. Probe after one till pass: scheduler `fuel` postings `[6625, 6000]` alongside purchase `fuel_expense` `[24000]`; a 200 L tank dropped to 128.45 L.

**Impact.** The persona's 5% bulk rebate discounts only the delivery line. The per-hour charge dominates and is unchanged, so careful fuel buying cannot reduce the main fuel expense; cash is also effectively charged twice for the same operation.

**Fix.**
1. Make `postWorkOrderCosts` consume the tank delta at the marginal delivered price: pass `burnL` and a per-litre price from the machinery tick, debit `fuel`, and credit the diesel inventory asset rather than `cash`.
2. Remove the independent $12/h cash posting for machines in the fuel regime; if it must remain as a no-tank fallback, gate it on `machine.fuelTankL === undefined` and expose the active cost model in tool data.
3. Unify on one expense account (or document the split explicitly in `lat.md/finance.md#Ledger`) and add a test asserting total fuel cash outflow equals litres burned times delivered price.

## F-03 - HIGH (NEW) - Catalogued fuel supply shock has no effect on fuel price or availability

**Evidence.** `src/farmbench/catalog/data/supply-shocks/shocks.json` defines `shock-fuel-rationing` (price 1.5, rationing 60). `supplyShockPriceMultiplier` (`src/farmbench/engine/supply-shocks.ts:108`) and `rationedSupplyQuantity` (`:158`) work in isolation (probe: 1.5 and 50 L/50 L short). But:
- No fuel tool imports or calls `supplyShockPriceMultiplier`; its callers are `src/farmbench/engine/input-market.ts:605` and the read-only `src/farmbench/tools/registry/advanced-systems.ts:245`.
- `src/farmbench/engine/supply-shocks.ts:385` skips every scheduled order with `kind !== 'input_delivery'`; fuel orders are `kind: 'fuel_delivery'` (`machinery-logistics.ts:507`), so rationing never applies.
- `deliverDueFuel` (`machinery-system.ts:407-483`) settles the full ordered quantity.
- `get_supply_shocks` reports a fuel multiplier/rationing the buy path ignores.

**Fix.**
1. Quote fuel through the shared catalog/shock/macro helper at `input-market.ts:605`, keyed on `productId: 'diesel'`, category `fuel`, before the bulk-tier rebate.
2. Apply `rationedSupplyQuantity` to `fuel_delivery` orders (either in the shock pass at `supply-shocks.ts:385` or in `deliverDueFuel`), refund undelivered prepaid cash with a balanced posting (mirror `supply-shocks.ts:418-444`), and emit `FUEL_RATIONED`.
3. Surface active fuel shock fields in `buildObservation` (F-05) so inventory pre-buys have an observable payoff.

## F-04 - MEDIUM (NEW; also still-open cross-persona) - Reserve floor is a dead constant

`FUEL_TANK_RESERVE_L = 5` exists only at `src/farmbench/engine/machinery.ts:595`; no engine or tool caller. Burn sets tanks to 0 (`src/farmbench/engine/machinery-system.ts:158-168`), dry pauses at `:187-199`. Fix: consume the constant in burn/refuel, expose `reserveFloorL` and a `FUEL_RESERVE_LOW` warning.

## F-05 - MEDIUM (NEW) - No fuel information in `buildObservation`

`src/farmbench/engine/observe.ts` has no tank, diesel, burn, or fuel-shock field. The agent must join `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts:143-211`), `get_inventory`, and `get_supply_shocks`; no burn forecast exists. Fix: add a bounded `fuel` view with `yardDieselL`, per-machine tank/capacity/winterDiesel, `forecastBurnL` for queued orders, and fuel-shock fields with enabling-tool hints.

## F-06 - MEDIUM (NEW) - Dry-stall alert lacks the recovery path; `resume_work_order` refuses it

`src/farmbench/engine/observe.ts:881-883` names `repair_machine` + `activate_work_order` for breakdown pauses, but a `machine refuel — tank dry` pause falls through to a bare reason at `:890`. `resume_work_order` uses `autoResumeDecision` (`src/farmbench/tools/registry/scheduler.ts:1029`; `src/farmbench/engine/scheduler/carry-over.ts:330`) and returns `WORK_ORDER_PAUSED` for operator pauses; the working path is `refuel` then `activate_work_order` (probe-confirmed). Fix: add a dry-fuel alert branch and a fuel-specific `enablingTool` on `get_work_order_resume`.

## F-07 - LOW (NEW; also still-open cross-persona) - Funds check uses gross, debit uses discounted cost

`src/farmbench/tools/registry/machinery-logistics.ts:314-315` and `:552-553` test affordability against undiscounted `litres * (DIESEL + FEE)`, while `scheduleFuelDelivery` charges `fuelDeliveryCostCents(litres)` at `:476`. Fix: use the actual charge in both checks.

## F-08 - LOW (NEW) - Delivery timing not expressible

`refuel` exposes `litres`, `source`, `grade`, `machineId` but no delivery-day; `nextMorning` (`machinery-logistics.ts:419-426`) always picks day+1. Fix: add optional bounded `deliveryDay` and carry it on the scheduled item.

## F-09 - LOW (NEW) - Hardcoded price diverges from catalog

`DIESEL_PRICE_CENTS_PER_L = 120` (`src/farmbench/engine/machinery.ts:588`) vs catalog base 118c/L in `src/farmbench/catalog/data/products/fuel.json`; macro/quote adjustments in `input-market.ts:605+` never reach fuel. Fix: derive the quote from the catalog path.

## F-10 - INFO (NEW) - Seed-1 profit is not fuel-driven

Full-year no-fuel run: `navCents 21,178,013`, `cashCents 4,593,345`, zero fuel postings; bulk-buy variant is NAV-neutral with lower cash and only one order accepted before the 2,000 L cap. The ~$54k cash loss is fixed-cost/yield driven (`lat.md/validity-evidence.md#Baselines`). No fuel-only fix should claim profitability; keep pass criteria at "fuel decisions change cost and work throughput".

## F-11 - LOW (NEW) - `refuelTank` helper is dead; fill logic duplicated

`src/farmbench/engine/machinery.ts:150-156` exports `refuelTank`, but fill/clamp is inlined in `machinery-logistics.ts:223-232` and `:294-313`. Fix: call the helper from both paths and add a test pinning the single implementation.

## v1 / v2 finding status

No v1 or v2 `fuel-logistics-farmer` folder exists (new prompt 82); there are no prior scenario findings to mark FIXED or still-open. The shared program context in `lat.md/agent-readiness.md#Agent readiness audits` records that profitability floors/fixed-cost-yield calibration remain open by design; this audit's F-10 defers to that same external-data decision.

## Suggested fix order

1. F-01 (crash) -- blocking for any multi-order fuel strategy.
2. F-03 (shock wiring) and F-02 (cost reconciliation) -- make the persona's edge economically real.
3. F-05 and F-06 (orientation and recovery) -- make the loop agent-playable.
4. F-04, F-07, F-08, F-09, F-11 (consistency and completeness).
5. Re-run the seed-1 comparison from stage 7 after 1-3; leave F-10 to the external calibration decision.
