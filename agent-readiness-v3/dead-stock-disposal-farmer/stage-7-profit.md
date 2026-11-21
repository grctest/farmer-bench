# Stage 7 — Profit

## Intended behavior

A fixed-seed 365-day year should reward prompt disposal and punish delay through charges, fines, and disease, so that disposal discipline is economical rather than cosmetic. `lat.md/finance.md#Ledger` states that every money movement is a balanced posting and statements derive from the same postings; `lat.md/finance.md#Night settlement` fixes the Night order; `lat.md/scoring#NAV and outcomes` is where balances become outcomes. The root `README.md:3-5` is explicit that the shipped reference result is not yet reliably profitable, and `lat.md/agent-readiness.md#Final remediation pass (current implemented state)` lists profitability floors and fixed-cost/yield calibration as the remaining external-data item.

## What works now

Disposal money is real and settled: `payCost` in `src/farmbench/tools/registry/animal-care.ts:71-90` posts balanced `losses`/`cash` entries for each `husbandry_task dispose` (probe: 7,500c for renderer, 7,500c for a successful compost after a bedding task), and the late fine posts another 15,000c when the agent disposes after the window (probe: `DISPOSAL_LATE` on day 26, cash down accordingly). Under `realism_v1`, compounding fines are geometrically large and real (314,888c by day 26) and an `enteric` infection adds the standard disease health/mortality penalties (`src/farmbench/engine/livestock-tick.ts:507-513`). Spill penalties post nightly (`src/farmbench/engine/waste-system.ts:294-353`). So a delayed farm can be made to lose money *if* the opt-in ruleset is used and the agent actually calls dispose.

## What is broken or missing now

**Delay is economically free on the default run.** In seed-1 `standard`, 8 undisposed deaths over 25 days produced no compounding fines, no pathogen, no inspection standing hit, and no notice-to-comply fine. The only charge was the 2,500c spill penalty from an unrelated deliberate spill. The 15,000c late fine fires *only when the agent calls `husbandry_task dispose` late* (`src/farmbench/tools/registry/animal-care.ts:399-405`), so simply never disposing avoids it entirely. The persona's entire cost-of-delay signal is therefore absent from the public default.

**The published year is loss-making regardless of disposal discipline.** `docs/reference/scripted-year-baseline.json` seed 1 reports `openingNavCents: 26,586,000`, `terminalNavCents: 20,951,406`, `profitCents: -5,634,594`, `profitable: false`. `lat.md/agent-readiness.md` records that all reference seeds remain about $50k in the red with no profitability floor, requiring external fixed-cost/yield calibration — an open item by design, not a wiring bug. A strategy whose edge is a few hundred dollars of disposal charges cannot overcome a $56k structural loss.

**Chosen method is free, so the cost-risk trade is fake.** `manage_predation action=dispose` returns `costCents: 0` (`src/farmbench/engine/predation.ts:316`) and posts nothing; the settled method is chosen separately through `husbandry_task` (stage 3). The agent cannot be rewarded for picking a cheaper lawful method through the tool that advertises the choice.

**Inspection outcomes never affect standing or score.** `wasteInspectionOutcome`'s `standingHit` (`src/farmbench/engine/waste-system.ts:542`) is unreachable (stage 6), so keeping inspectors satisfied has no economic or scoring consequence. `get_finance`/`get_observation` show cash and notices but no disposal-liability or standing bucket tied to compliance.

## Exact fixes

1. Resolve DS-01: make the compounding and pathogen passes live on `standard` (golden update required for `src/farmbench/engine/finance-system.ts:110`) or require `realism_v1` in the scenario contract. Until then a seed-1 public run cannot reward or punish disposal at all.
2. Make delay itself costly in `standard`: have `advanceWasteNightTick` (or a new `deadStockDutyNight`) accrue the `wasteDutyCostCents('dead_stock')` charge and a severity/day-scaled fine for every night a death remains uncleared, rather than only charging when the agent calls dispose.
3. Unify method selection and settlement (stage 3 fix 1-2) so the price and risk trade is expressed once and posted to the ledger through the same tool.
4. Wire inspection standing into reputation/scoring (stage 6 fix 1) so compliance has a payoff beyond avoided fines.
5. Address the structural profitability floor with external economic data (fixed-cost/yield calibration) as recorded in `lat.md/agent-readiness.md#Final remediation pass (current implemented state)`; do not invent arbitrary constants locally.
6. Publish disposal-specific P&L lines (compounding fines, late fines, method cost, disease loss) in `src/farmbench/engine/financial-report.ts#buildFinancialReport` so a post-season review can verify that prompt disposal won.
