# Stage 8 - Settlement and evidence

Question: does a fixed-seed 365-day year show the value actually landing in cash, receivables, NAV or buyer standing, or is the mechanic cosmetic?

## Evidence chain

- Cash: the standing multiplier changes the sale price at spot (`markets-tool-sell-spot.ts:452`), forward delivery (`marketing-contracts.ts:1140`), elevator (`elevator.ts:1321`), direct channels (`market-channels.ts:958`) and lot settlement (`market-sale-paths.ts:621`); terms change the shortfall buyback (`marketing-contracts.ts:1320`) and credit spread (`credit.ts:779`).
- Receivables: a forward delivery books `receivableCents` and later collects it; the standing multiplier is inside the delivered price (`marketing-contracts.ts:1137-1142, 1440-1460`). A deferred-pay buyer default would haircut the receivable (`:867-877`) but is unreachable (stage 5).
- NAV: reputation itself is explicitly not valued into NAV (`reputation.ts:5-6`); a haircut receivable lowers cash/NAV when it occurs; the buyback payable raises liabilities.
- Standing: sale settlement calls `recordBuyerSale`, defaults call `recordDefaultReputation`, violations call `recordViolationReputation`; the graph persists across the season.
- Evidence: `get_reputation` report (`community.ts:475`), `get_market_standing` (`market-channels.ts:441`), observation standing slices (`observe-views.ts:864, 1309, 1574`), and per-sale responses that echo multipliers (`logistics.ts:2067`).

## What works

The reputation graph is real state that moves on real events and re-prices cash and terms. The mechanic is not cosmetic.

## What is broken or missing

- No runtime probe was executed, so no fixed-seed dollar figures are claimed; source-level the price band is only +/-5% and the terms band +/-10%.
- No per-counterparty P&L or standing history is reported: the agent sees the current score and last reason only (`reputationReport`, `reputation.ts:462-500`), not the events that moved it over the year.
- Blacklist removal restores `lastAuditPassed`-style flags through `restoreDefaultReputation` but the observation does not show the appeal history.

## Agent impact

The agent can act on standing but cannot audit its trajectory over the season.

## Fix

Persist a bounded standing event log per counterparty (`{day, delta, reason, sourceTool}`) and project the last N events into `get_reputation`; include `blacklistedSince`/`appealedAt` on blacklist entries.
