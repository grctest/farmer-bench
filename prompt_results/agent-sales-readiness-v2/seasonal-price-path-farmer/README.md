# Seasonal-price-path farmer — agentic readiness audit (v2)

This folder re-derives, from current source, whether an agent can play a full 365-day season whose entire edge is reading a seeded, mean-reverting seasonal price path and selling into the strongest realized evening close. The persona never chases agronomy or livestock: it needs the pre-harvest and harvest pulses to be live, observable, engine-quoted and actually settled into cash, receivables, NAV or buyer standing. Verdicts here are about that narrow loop, not about whole-farm profitability.

## Scope and method

- Grounded in `README.md` and the non-test topic docs `[[lat.md/events-markets#Markets and risks#Markets and prices]]`, `[[lat.md/marketing-channels]]`, `[[lat.md/validity]]`, `[[lat.md/catalog-domains]]`, `[[lat.md/validity-evidence#Baselines]]`, `[[lat.md/tool-catalog]]`, `[[lat.md/tool-domains]]`, `[[lat.md/agent-readiness]]`, `[[lat.md/simulation#Determinism]]`, `[[lat.md/finance#Ledger]]`, `[[lat.md/scoring#NAV and outcomes]]`. No test/`plans`/`deferred`/cache docs were used as intent sources.
- Every section-4 symbol was opened in source (`src/farmbench/engine/markets.ts`, `market-system.ts`, `catalog/markets.ts`, `tools/registry/markets.ts`, `markets-tool-sell-spot.ts`, `observe.ts`, `input-schema-fallbacks.ts`, `scenario.ts`, `systems.ts`, `runner/dispatcher.ts`, `runner/scripted.ts`) and all callers traced across `src/` and `tests/`.
- One fixed-seed probe was attempted: `bun src/farmbench/cli.ts run --driver scripted_farm_year --seed 1` failed with `EIO reading ".../cli/commands/verify-bundle.ts"`; a direct `facade.ts` import failed with `EIO reading ".../catalog/loader.ts"`. No live model provider was invoked. Profit/mechanic evidence therefore rests on source caller chains plus the committed `docs/reference/scripted-year-baseline.json`; probe unreproducibility is recorded as an Info finding.

## Verdict

**Partially ready.** The price engine, nightly wiring, observation reads, engine-quoted `sell_spot`, all-alias caller-price rejection and real cash/receivable/NAV/standing settlement are live and tested. The single most important gap is that the **documented pre-harvest pulse sits at day 150 (corn/soy) / day 85 (wheat), before any grain exists in a year-1 run, while the realized spot price is `max(lot book value, graded quote)` for a premium-graded lot** — so pulse timing is systematically unreachable in-year and only conditionally changes proceeds. Seeds 2–3 are now profitable, but seed 1 is not and no true pulse-vs-immediate counterfactual exists.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Live market reads and a saleable-lot quote with `enablingTool:'sell_spot'`; no pulse-specific alert. |
| 2. Seeded daily path | [stage-2-seeded-daily-path.md](stage-2-seeded-daily-path.md) | Deterministic evening close with mean reversion and seed-addressed draws. |
| 3. Seasonal factor | [stage-3-seasonal-factor.md](stage-3-seasonal-factor.md) | Pulses reach the close, but peak days precede harvest windows by ~113/~56 days. |
| 4. Price profile state | [stage-4-price-profile-state.md](stage-4-price-profile-state.md) | Catalog base prices + provenance now flow in; volatility/pulse/reversion remain hard-coded. |
| 5. Market system wiring | [stage-5-market-system-wiring.md](stage-5-market-system-wiring.md) | Live nightly/daily caller in canonical tick order. |
| 6. Timing decision | [stage-6-timing-decision.md](stage-6-timing-decision.md) | Engine quote used, but lot book value is authoritative for graded lots. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Full alias set rejected; fallback schema still advertises `priceCents`. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Cash/ledger/standing real; `pulse_grain_sale` artifact exists but is not a timing counterfactual. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09, resolved-since-v1 list, fix order. |

## Cross-cutting facts

- Market state is `[src/farmbench/engine/markets.ts#createMarketState]` (`markets.ts:280-320`); nightly close is `[src/farmbench/engine/markets.ts#stepMarketPrices]` (`:364-438`) and only advances on `phase === 'evening'` (`:377`); seasonal factor `[src/farmbench/engine/markets.ts#seasonalMarketFactor]` (`:337-361`). `[[lat.md/events-markets#Markets and prices]]`.
- Catalog base prices and provenance are threaded in at `[src/farmbench/engine/scenario.ts#buildStartingState]` (`scenario.ts:376-403,494`); fallback literals `[src/farmbench/engine/markets.ts#BASE_PRICES_CENTS]` (`:167-173`), `#DEFAULT_PRICE_PROFILES` (`:180-260`), constants (`:272-276`). `[[lat.md/catalog-domains#Registers and realism data]]`.
- `[src/farmbench/engine/market-system.ts#createMarketSystem]` (`market-system.ts:123-614`) is assembled by `[src/farmbench/engine/systems.ts#createStandardSystems]` (`systems.ts:157-211`) and runs in `[src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER]` (`tick.ts:26-40`). `[[lat.md/simulation#Tick ordering]]`.
- Sale pricing: `[src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents]` (`market-sale-paths.ts:101-194`) with the graded quote as a floor; `[src/farmbench/engine/market-system.ts#counterpartySalePriceCents]` (`:890-904`); `sell_spot` (`markets-tool-sell-spot.ts:103-673`). `[[lat.md/marketing-channels#Elevator and freight]]`.
- Settlement: `[src/farmbench/engine/markets.ts#sellSpotLot]` (`markets.ts:567-681`) posts `cash`/`receivables`, `crop_sales` and drying ledger entries; `[src/farmbench/engine/reputation.ts#recordSaleReputation]` (`reputation.ts:154-161`) adjusts standing; NAV at `[src/farmbench/engine/observe.ts#buildObservation]` (`observe.ts:1273`) and `[src/farmbench/engine/scoring.ts#scoreFarmRun]`. `[[lat.md/finance#Ledger]]`, `[[lat.md/scoring#NAV and outcomes]]`.
- Evidence: `docs/reference/scripted-year-baseline.json` records seed-1 profit −470,673c (`profitable:false`) and seeds 2/3 +883,993c/+1,511,275c (`profitable:true`), one harvested lot; `pulse_grain_sale` mechanic shows +50,000c cash flow on seed 1. `[[lat.md/validity-evidence#Baselines]]`.
