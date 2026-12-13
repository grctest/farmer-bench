# Findings and fixes - 29 spot-sale anti-mint

Severity is agent-readiness impact. Every finding cites a file/symbol chain; no runtime probe was run in this batch.

## Medium

### M1 - `counterpartySalePriceCents` is a dead quote authority
- Evidence: `src/farmbench/engine/market-system.ts#counterpartySalePriceCents` (`market-system.ts:1458-1480`) is referenced only by its definition and public re-exports; the live standing multipliers are applied directly at `markets-tool-sell-spot.ts:452`, `marketing-contracts.ts:1140`, `market-sale-paths.ts:621`, `elevator.ts:1321`, `market-channels.ts:958` and `logistics.ts:1553`.
- Impact: the prompt's named single quote authority has no caller, so there is no one place enforcing the standing-adjusted quote.
- Fix: delete it or route every spot sale through it so one function owns the quote.

### M2 - `authoritativePriceCentsPerUnit` and `priceIsStateDerived` are caller-trusted seams
- Evidence: `sellSpotLot` skips `spotQuoteForLot` when `authoritativePriceCentsPerUnit` is supplied (`markets.ts:1013-1016`), then settles that value unless `priceIsStateDerived` is false (`:1022-1038`). The flag is a plain boolean argument; the only caller passing the authoritative price is `markets.ts:240-250` (state register price, flag true).
- Impact: no current agent-reachable mint, but the anti-mint guarantee rests on caller honesty rather than an enforced token. A future handler that forwards a caller value would mint.
- Fix: remove the parameter or require the price to be recomputed inside `sellSpotLot`; derive the state-derived decision from the quote object instead of a caller boolean.

### M3 - Bounded caller price influence survives on non-spot outlets; rejection lacks an enabling tool
- Evidence: `sell_spot` rejects price args with `INVALID_SALE`/`CALLER_PRICING_IGNORED` but no `enablingTool` (`markets-tool-sell-spot.ts:250-261`); specialty settlement honours a clamped caller `discountCents` (`markets-specialty.ts:1342-1356`, cap 40 c/unit) and negotiated settlement pays a session price inside 0.5x-2x the engine mark (`advanced-systems.ts:680-740`; `negotiation.ts:111-127`).
- Impact: the "engine quote only" rule is exact for spot but banded elsewhere; an agent can receive up to twice the mark on a negotiated sale.
- Fix: document the bands as part of the anti-mint policy, add `enablingTool`/guidance to the spot rejection, and consider tightening the negotiation upper band.

## Low

### L1 - Friction spread term is always zero at call sites
- Evidence: `spotSaleFrictionCents` prices `bidAskSpreadCents` (`transaction-friction.ts:312-332`) but both callers pass the same value for bid and ask (`markets-tool-sell-spot.ts:790-793`; `markets.ts:1070-1073`).
- Fix: pass the real bid/ask or delete the spread term.

### L2 - Rejection ordering and one-alias-at-a-time errors
- Evidence: the spot price rejection runs after the standing and lien gates (`markets-tool-sell-spot.ts:216-261`); the livestock rejection reports a single `field` (`registry-livestock-sales.ts:520-536`).
- Fix: check price args first and list all supplied aliases.

### L3 - `sellSpot` wrapper ignores its price argument
- Evidence: `src/farmbench/engine/markets.ts#sellSpot` (`markets.ts:787-825`) forwards `priceCentsPerUnit` to `sellSpotLot` without `priceIsStateDerived`, so `sellSpotLot` always substitutes the quote (`:1035-1038`).
- Impact: the parameter is dead and misleading.
- Fix: remove the parameter or document that it is advisory.
