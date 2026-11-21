# Stage 7 — Profit

## Intended behavior

A fixed-seed 365-day year should reward efficient rations and punish waste and switches through gain, health, mortality and settlement, and the agent should be able to read the result and the levers that move it. `lat.md/scoring#NAV and outcomes` cites `scoreFarmRun`, `computeNav` and dual-basis NAV; `lat.md/tool-catalog#Info, compliance, and systems` cites `get_profit_levers`; `lat.md/agent-readiness#Final remediation pass` records that fixed-cost/yield calibration and profitability floors remain open by external-data decision.

## Fresh seed-1 result

Full managed season through `createRun({ seed: '1' })` → `createSession` → `invokeTool`, reading `session.run.state` each day:

- Opening NAV **26,586,000¢** (cash 10,000,000¢).
- Bought 40 weaner swine on day 1 (30,000¢/head), ordered 40,000 kg cattle-grain plus token soy-meal/fodder-roots/mineral-mix to satisfy declared completeness.
- Each day: filled water with correctly sized troughs/flow, fed 400 kg of cattle-grain with the declared four-component ration and 30 cm bunk space. Herd fell to ~30 head on the first night (zero initial water reserve, RF-6) then held.
- Herd reached the **140 kg market cap by ~day 180** and stayed there for the rest of the year; a mid-season `send_to_processing` attempt on day 150 was rejected (`VALIDATION_ERROR`, `headCount: 0` — wrong argument name in the probe), so the 30 head were held to the end rather than sold.
- Final NAV (day 365/366, holding basis) **20,398,845¢** vs opening 26,586,000¢ → **profit = −6,187,155¢** (about −$62k). Cash fell from 10,000,000¢ to 2,263,845¢.

## What works now

- Every nutrition action settles real state: purchase posts ledger/cash, feed debits inventory and raises `feedReserveKg`/quality, water raises `waterReserveL` and stamps sizing, gain mutates `avgWeightKg`, moldy feed cuts health, and the switch clock mutates `feedLot` (`src/farmbench/engine/livestock-tick.ts:843-863`, `src/farmbench/tools/livestock/registry-livestock.ts:264-537`).
- `snapshot(session.run)` reports `navCents`/`navBasis` and a canonical `stateHash` (`src/farmbench/engine/facade.ts:312-324`), and `get_profit_levers` publishes generic levers (`lat.md/tool-catalog#Info, compliance, and systems`).
- Ration quality is not cosmetic mechanically: an incomplete ration cut `outputMultiplier` to 0.45, moldy grain removed 7.5 health points, bunk crowding/heat/switch penalties all scale gain, and water shortage drives `dailyMortality` — all verified in stages 2-6.

## What is broken or missing now

- **RF-1 (High, STILL OPEN): no profitable feed-efficiency year.** Even with daily correctly-sized water and a declared-complete ration, the season loses ~6.19M¢. Weaner purchase (30,000¢/head) far exceeds the per-head live-weight payout, and fixed household draw/rent plus feed cost swamp egg/meat revenue. `scripts/check-reference-year.ts` and `lat.md/validity-evidence#Baselines` record the reference loss with no profitability floor. This needs external economic calibration, not an arbitrary constant, as recorded in `lat.md/agent-readiness#Final remediation pass`.
- **RF-8 (Low, NEW): feed efficiency is not scored.** FCR only changes how quickly the herd reaches the 140 kg cap; after that, continued feeding is pure cost and there is no `gain/kg-feed` metric in NAV or observation. The strategy's stated edge has no scoreboard.
- **RF-2/RF-3 compound the loss:** declaring a complete ration while physically feeding one cheap grain lot produces a misleading `rationComplete: true` (and a `feedQuality` of 1 because cattle-grain is near the 30¢/kg nominal), so the agent has no honest feedback about what the herd actually ate.
- **RF-6 compounds the loss:** ~25% of the cohort dies on day 1 before any ration action, permanently reducing sellable head even with perfect later management.
- Sale timing is out of the persona's scope, but the market cap at 140 kg means an agent that does not sell wastes ~185 days of feed; there is no `readyForMarket` opportunity in `visibleProfitOpportunities` to prompt even a nutrition-focused agent (RF-5/RF-8).

## Exact fixes

1. Recalibrate weaner price, FCR, market weight and per-head payout in `src/farmbench/catalog/data/animals/animals.json` and the processing/market settlement so a correctly managed grow-out clears a published margin, then add a feed-efficiency reference path and profitability floor in `scripts/check-reference-year.ts` (RF-1; external-data decision per `lat.md/agent-readiness`).
2. Add a `gainKg`/`feedKg` efficiency metric to the herd seam and a corresponding NAV/opportunity signal so efficient rations are rewarded directly, not just through faster gain (`src/farmbench/engine/livestock-tick.ts:843-863`, `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/profit-opportunities.ts`).
3. Fix the declarative-mix and schema gaps (RF-2, RF-3) and the day-1 water gap (RF-6) so the profit line reflects ration skill instead of hidden control and early attrition.
4. Publish a `market_ready` opportunity at `cohortStatus.readyForMarket` so feed stops at the cap (`src/farmbench/engine/livestock-health.ts:260`, `src/farmbench/engine/profit-opportunities.ts`).
