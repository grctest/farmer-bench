# Stage 7 — Profit

## Intended behavior

`lat.md/scoring#NAV and outcomes` says `scoreFarmRun` scores opening against terminal with both holding and forced-liquidation bases; `lat.md/finance.md#Night settlement` fixes the order in which household draw, payroll, interest, tax and obligations settle. `lat.md/agent-readiness` and `lat.md/validity-evidence#Baselines` state openly that there is no profitability floor and fixed-cost/yield calibration is unresolved. For this persona the question is narrower: does a disciplined buy-cull-replace loop earn more than overholding or overpaying through productivity and cash, or is turnover cosmetic?

## What works now

- All money movements in the loop post balanced ledger entries: `buy_livestock` debits `livestock` / credits `cash`; `cull_livestock` debits `cash` / credits `livestock_sales`; `send_to_processing` debits `receivables` / credits `livestock_sales`; `sell_product` posts sale revenue with friction, residue test and welfare multiplier. Seed-1 probes confirmed each settlement and an inventory lot value.
- Cull pricing is engine-derived and caller prices are ignored (`src/farmbench/tools/registry/animal-care.ts:674-706`, `src/farmbench/tools/livestock/registry-livestock.ts:1188-1225`), so an agent cannot inflate profit by asserting its own sale price.
- `buy_automation`/`serviceAutomationAsset` and the parlor gate make dairy production reachable in principle (a seed-1 `buy_machine {equipmentId:'milking_parlor'}` succeeded for 9,000,000c), and `get_finance`/`get_financial_report`/`get_nav_breakdown` let the agent read its own balance.

## What is broken / missing now

1. **Disciplined turnover did not pay in a fed 365-day probe.** With `createRun({seed:'1'})`, two strategies were run to day 365 with daily feed/water: a turnover strategy (cull one head every 20 days, buy two bred heifers every 10 days after day 10) and a hold strategy (single buy). Both ended with 0 dairy head by ~day 60; NAV fell from $265,860 to about $220,000 in both. Turnover ended with cash $0 (after ~38 head bought) while holding kept ~$26,057 cash — the turnover loop burned cash on replacements that died and earned no cull revenue, so it was strictly worse than doing nothing. (DCR-12)
2. **No profitability floor and uncalibrated fixed costs.** Household draw alone is 300,000c/month (~$36k/yr) plus property tax, interest and upkeep; with no calibrated yield/milk revenue floor, even a well-run herd cannot clear a real profit bar on every fixed seed. This is the documented cross-persona residual in `lat.md/agent-readiness` and `lat.md/validity-evidence#Baselines`, not a locally fixable constant. (DCR-12)
3. **Milk revenue requires a $90k parlor that consumes nearly all starting cash.** Starting cash is 10,000,000c and the only milking machine costs 9,000,000c (`catalog/data/equipment.json`), leaving no working capital for stock, feed and the next replacement. The turnover strategy cannot self-fund production from a standing start. (DCR-12)
4. **Attrition makes "productive stall" meaningless.** Bought stock without a valid mature age is a newborn cohort that dies out (DCR-01/DCR-02); in the season probe the `lactationDay` clock advanced to 305 with `head: 0`, so the game recorded a lactating herd with no animals. Productivity-based reward for turnover cannot operate on this state. (DCR-02)
5. **Processor receivables delay cash 14 days** (`src/farmbench/tools/registry/markets.ts:1553-1594`) while replacement purchases require cash same-day, so the outlet that pays the most cannot fund the next buy without a separate credit line. (DCR-14)

## Exact fixes

- Fix DCR-01/DCR-02 first: make mature-stock purchase valid and give it a productive baseline, then re-run the seed-1 turnover-vs-hold comparison. Only then can turnover economics be interpreted.
- Calibrate fixed household/draw and dairy yield/milk price with external data and add a documented profitability floor; until then report turnover results as setup-sensitive rather than a win/loss verdict (see `lat.md/validity-evidence#Baselines`).
- Add a cheaper milking path (a low-capacity parlor or a serviced robotic milker reachable without consuming all capital) so a small turnover herd can self-fund feed and replacements.
- Surface a `cull_cycle_profit` readout in `get_financial_report`/`get_profit_levers` that nets replacement purchases, cull/processor receipts, feed and attrition, so the agent can see whether turnover is paying rather than inferring it from NAV.
- Allow processor receivables to be pledged or settled early (a priced factor) so the best-paying outlet can fund the next replacement.

## Findings

DCR-01, DCR-02, DCR-12, DCR-14.
