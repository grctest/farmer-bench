# Stage 7 - Profit

Intended behavior: a fixed-seed 365-day year should reward well-timed bulk buying and punish just-in-time exposure through input cost; the whole point of the persona is that purchase timing is the edge. `lat.md/scoring.md#Scoring and benchmark#NAV and outcomes` defines `scoreFarmRun` and the holding/forced-liquidation bases; `lat.md/validity.md#Validity#Calibration and performance` notes calibration guardrails; the root `README.md` already warns the shipped driver is not reliably profitable.

## What works now

- A full 1,460-tick seed-1 year is reachable through the dispatcher without crashes; procurement orders settle and the run scores. `navSnapshot` (`src/farmbench/engine/facade.ts:299`) reports `navCents` and basis.
- Macro-adjusted unit quotes do move (stage 2), and bulk discounts are applied honestly at purchase (stage 4), so the mechanics that would support a timing edge exist in isolation.

## What is broken or missing now

F-13 (CRITICAL, still-open): a full seed-1 year pays nothing for the strategy. Probe running three policies to tick 1,460 (365 days) at seed 1:

- no purchases: final `navCents = 21,178,013`
- bulk buy on day 1 (500 lb fertilizer-n + 500 L yard diesel): final `navCents = 21,178,013`
- buy on day 300 (same order): final `navCents = 21,178,013`

NAV is identical to the cent. Buying converts cash into inventory at book value (`src/farmbench/engine/input-market.ts:768-780`, `:901-917`; `scoring.ts:163-213` sums inventory at lot value), so even the bulk discount does not create NAV - the agent simply holds more physical input for less cash, and with no shocks (F-09) and no carrying cost (F-10) that extra physical stock has no economic payoff. Opening NAV was 26,586,000c, so every run loses about 5,408,000c (~$54,080) to household draw and fixed costs with no profitability floor. This matches the post-v2 open item recorded in `lat.md/agent-readiness.md#Agent readiness audits#Post-v2 remediation pass (current implemented state)`: profitability floors and fixed-cost/yield calibration remain open pending external economic data.

Supporting defects that make timing cosmetic: F-04 (bulk fuel fixed price), F-09 (shocks absent in standard), F-10 (no carrying cost), F-03 (energy leg dead), F-07/F-08 (discount tiers and caps miscalibrated).

## Exact fixes

1. Wire supply shocks into the standard ruleset (F-09) and route yard fuel through macro/shock pricing (F-04) so JIT exposure has real stockout/price risk and early bulk buys have real value.
2. Add an inventory carrying cost (F-10) so holding stock is a genuine cost, and value remaining inputs at a replacement/market mark rather than pure cost so a discounted bulk buy can show up as NAV value.
3. Resolve the external-data/product decision on fixed-cost/yield calibration and a profitability floor (already flagged in `lat.md/agent-readiness.md#Agent readiness audits#Final remediation pass (current implemented state)`); this is a calibration change, not an arbitrary constant, and must be validated through the V1-V9 gates in `lat.md/validity.md#Validity#Publication gates`.
