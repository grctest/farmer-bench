# Stage 7 - Profit

**Does a fixed-seed 365-day year reward early, compliant ordering and punish late or short supply?**

## Intended behavior

`lat.md/scoring.md#NAV and outcomes` defines terminal NAV on holding/forced-liquidation bases, and `lat.md/enterprise-economics.md#Varieties and soil grading` plus `lat.md/events-markets.md#Markets and prices` describe how planted seed becomes a graded, sold lot. The persona's claim is that supply security is an economic edge: early compliant orders avoid delay and cost, while late/short supply should push planting into a worse window or block it outright.

## What works now (probe/code verified, seed 1)

- The full clock advances correctly: a 365-day dispatcher run reached `day 365, ticks 1456` (4 phases/day), with no invariant failures, matching `lat.md/simulation.md#Phase clock`.
- Ordered seed genuinely arrives and carries quality/identity into the crop stand: `deliverDueInputOrders` mints the lot (`input-market.ts:873-958`), `plant_field` records `seedLotId` on the work-order effect (`src/farmbench/tools/registry-work-order-planting.ts:555-579`), and `seedLotEstablishmentFactor` applies germination/vigor/purity/storage/age at settlement (`src/farmbench/engine/crop-completion.ts#seedLotEstablishmentFactor:143-195`, applied at `:458-473`). So certified versus saved seed is economically real at establishment.
- Deposit, discount, saved-seed cost share, and the licence fine all post balanced ledger entries (`input-market.ts:768-780`, `:312-394`; `specialty-contracts.ts:396-423`). Probe: a 50,000c stewardship fine moved cash exactly; bulk discount on 100 seeds was 10c; saved-seed cost was 30% of list.

## What is broken or missing now

- **F-01 (High): short supply is not punished and early supply is not required.** With zero seed inventory, `plant_field({fieldId:'F-001', cropId:'corn', seedUnits:100000})` returned `OK`, created an active work order (`WO-001`), and charged a synthetic `provisionalCropSeedCostCents` of 30,209c (`src/farmbench/tools/registry-work-order-planting.ts:327-372`). `runScheduler` (`src/farmbench/engine/scheduler/index.ts#runScheduler:244`, loop at `:333-419`) gates on crew, machine, qualification, trafficability, and daylight but checks no seed inventory. Probe: this "no seed bought" run completed the year. There is no `INSUFFICIENT_INVENTORY`, no queue, no planting delay, and no `enablingTool: 'order_input'` - so buying early is cosmetic.
- **F-02 (High): no seed shock to survive.** No shock can touch seed (see `stage-4-shocks.md`), so "rerouting around shocks" never changes cost or timing and cannot distinguish a good buyer from a late one.
- **F-07 (Medium): seed prices are a 1-cent floor.** Even when supply is bought correctly, the cash difference between early and late orders is negligible; there is no meaningful procurement P&L to optimize.
- **Full-year probe (seed 1):** opening NAV 26,586,000c; final NAV 26,586,000c; cash fell from 10,000,000c to 4,562,195c. Net wealth was flat and procurement generated no reward. This is consistent with the cross-persona residual that fixed-cost/yield calibration leaves no profitability floor (`lat.md/agent-readiness.md#Final remediation pass (current implemented state)`), but the specific reason here is that the supply mechanic never binds.
- The planted field did not produce a compensating sale in this minimal probe, so no conclusion is drawn about general crop profitability; the scope guardrail excludes variety/fertility/marketing calibration except where seed supply changes it.

## Exact fixes

1. Make `plant_field` (and the zone variant at `src/farmbench/tools/registry-work-order-planting.ts:947-1002`) require real matching seed inventory: if `matchingSeedQty < seedUnits`, return `INSUFFICIENT_INVENTORY` with `enablingTool: 'order_input'` and the required `quantity`/`productId`, or queue the order with a resume condition that waits for delivery. Remove the provisional-cost fallback for dispatcher-driven runs (keep it behind an explicit legacy flag for scripted drivers if needed).
2. Add a scheduler-side seed gate at activation/`runScheduler` so a seed lot cannot be consumed twice and a `proposed`/`queued` plant cannot run before its order arrives (`input-market.ts#deliverDueInputOrders:873-958`).
3. Add seed-category shocks and supplier flags (F-02) plus sourced seed prices/caps (F-07), then add a seed-1 regression asserting: early compliant order -> on-time full establishment; late/short order -> delayed or refused planting and lower realized yield/cash.
4. Do not assert a profitability floor until external fixed-cost/yield calibration lands (`lat.md/validity-evidence.md#Baselines`); document that the supply edge is mechanical, not yet economically rewarded.
