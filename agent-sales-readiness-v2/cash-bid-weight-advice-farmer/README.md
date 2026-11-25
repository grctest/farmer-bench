# Cash-bid-weight-advice farmer — agentic readiness audit (v2)

This folder audits, from current source, whether an agent can play a full 365-day season whose entire edge is reading noisy cash bids and sell/wait weight-class advice and turning them into a real sale. The persona does no agronomy or livestock production: it needs the signals to be generated, observable, interpretable and connected to settlement through the public tool surface.

## Scope and method

- Grounded in `README.md` and non-test docs `[[lat.md/events-markets#Market report rhythm]]`, `[[lat.md/tool-catalog]]`, `[[lat.md/cli-and-operations]]`, `[[lat.md/tool-domains]]`, `[[lat.md/validity]]`, `[[lat.md/validity-evidence#Baselines]]`, `[[lat.md/marketing-channels]]`, `[[lat.md/agent-readiness]]`.
- Opened every section-4 symbol and helper (`market-rhythm.ts#cashBidCents/#weightClassAdvice`, `tools/registry/market-rhythm.ts`, `tools/registry/markets.ts#place_limit_order`, `market-system.ts#createMarketSystem/#settleLimitOrdersNight`, `observe.ts#buildObservation`, `input-schema-fallbacks.ts`, `markets-tool-sell-spot.ts`, `markets.ts#sellSpotLot`, `runner/scripted.ts`) and traced all callers across `src/` and `tests/`.
- One fixed-seed probe attempted: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` failed with `EIO reading ".../cli/commands/verify-bundle.ts"`; a direct facade import failed on `catalog/loader.ts`. No live model provider was used; no result fabricated.

## Verdict

**Not ready.** Bids and weight advice are genuinely seeded, non-constant and reachable through `manage_markets action=bid`/`action=weight`, and the market system now has a real Night executor for limit orders. The single most important gap is that **no sale path consumes either signal**: `cashBidCents`/`weightClassAdvice` have only advisory tool callers, `send_to_processing` prices from weight × catalog prices, and the one executable bridge (`place_limit_order`) is described to the agent as a no-op — so interpreting the signals cannot change cash, receivables, NAV or buyer standing as documented.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Bid/weight routes exist but the default observation exposes neither signal. |
| 2. Bid generation | [stage-2-bid-generation.md](stage-2-bid-generation.md) | Seeded ±2% bid tied to a real close, advisory only. |
| 3. Weight-class advice | [stage-3-weight-class-advice.md](stage-3-weight-class-advice.md) | Non-constant wait/sell, but `finish` is dead and no herd is bound. |
| 4. Signal interpretation | [stage-4-signal-interpretation.md](stage-4-signal-interpretation.md) | No tool combines bid + advice into a concrete sale. |
| 5. Manage-markets route | [stage-5-manage-markets-route.md](stage-5-manage-markets-route.md) | `bid`/`weight` routes return data but leave state unchanged. |
| 6. Intent versus settlement | [stage-6-intent-versus-settlement.md](stage-6-intent-versus-settlement.md) | Night limit-order executor is now live; tool contract still claims no fill. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Real sale paths reject caller prices; advisory bid unlabelled. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Settlement mechanics real; no signal-driven artifact, seed 1 unprofitable. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-10, resolved-since-v1 list, fix order. |

## Cross-cutting facts

- `cashBidCents` (`src/farmbench/engine/market-rhythm.ts:137-152`) draws `uniform(seed,'markets.report',state.clock.day,'bid:<crop>',0)` and returns `current close * (0.98 + cadence*0.04)`; `weightClassAdvice` (`:154-167`) maps kg bands to `wait`/`sell` (the declared `finish` value is never returned). `[[lat.md/events-markets#Market report rhythm]]`
- Both helpers have exactly one production caller each — the `manage_markets` tool actions at `src/farmbench/tools/registry/market-rhythm.ts:55-96`. Neither is called by `sell_spot`, `send_to_processing` or any executor.
- `place_limit_order` (`src/farmbench/tools/registry/markets.ts:233-271`) parks a `limit_order` scheduled item returning `NOT_SIMULATED`; `[src/farmbench/engine/market-system.ts#settleLimitOrdersNight]` (`:922-1019`, called at `:254`) fills it at `marketPrice`, posts cash via `sellSpotLot`, records reputation and expires unfilled orders.
- `settle_elevator` is now registered at `src/farmbench/tools/registry/logistics.ts:802-804` (v1's phantom-tool gap is fixed); `sell_spot` rejects all price aliases (`markets.ts:91-103`; `markets-tool-sell-spot.ts:132-144`).
- Real settlement: `sellSpotLot` (`markets.ts:567-681`) → `recordSaleReputation` (`reputation.ts:154-161`) → NAV (`observe.ts:1273`; `scoring.ts#scoreFarmRun`). `[[lat.md/finance#Ledger]]`
- Evidence: `docs/reference/scripted-year-baseline.json:14-44` — seed 1 −470,673c unprofitable, seeds 2/3 profitable, one harvested lot; `limit_order_fill` scenario still records `NOT_SIMULATED`/0 cash (`:75-93`). `[[lat.md/validity-evidence#Baselines]]`
