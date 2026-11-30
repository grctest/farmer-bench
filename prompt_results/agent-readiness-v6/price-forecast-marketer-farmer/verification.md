# Verification — price-forecast marketer farmer (re-run 2026-11-29)

**Metadata:** HEAD `b170effb`; prior snapshot `b22a8a34`; `marketing-plan.ts` +50, `info-value.ts` +46, `info-network.ts` +56, `markets.ts` +52, new `validity/persona-lanes.ts` (+214). No source, test, config, catalog, `lat.md/`, prompt or reference artifact modified.

## Documents read (committed-artifact)
`lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, `marketing-channels.md`, `events-markets.md`, `information-programs.md`, `finance.md`, `finance-night.md`, `weather.md`, root `README.md`, `CHANGELOG.md`, `docs/reference/scripted-year-baseline.json`.

## Source modules inspected (source-verified)
- `tools/registry.ts#TOOL_REGISTRY:579`, `#availableToolsForState:715`, `#providerVisibleTools:741`, `#exportToolSchemas:807`; `tools/input-schema-fallbacks.ts:232,909`; `runner/tool-validation.ts:43`; `tools/registry-types.ts:357`; `runner/dispatcher.ts#invokeTool:901` (seed pass-through `:1495`).
- `tools/registry/market-rhythm.ts#marketRhythmToolEntries:20` (`manage_markets:24`, cash bid `:60`, weight class `:93`); `tools/registry/observe.ts#observeToolEntries`; `engine/market-rhythm.ts#advanceMarketRhythmNight:83`, `#cashBidCents:137`, `#weightClassAdvice:155`, `#supplyShockReadContext:195`.
- `tools/registry/info-advice.ts#infoAdviceToolEntries:232`, `adviceObservation` dispatch `:514`; `engine/info-network.ts#adviceObservation:337`; `engine/info-sensors.ts#sensorNoiseMultiplier:161,216`; `engine/info-subscriptions.ts#subscriptionNoiseMultiplier:151`.
- `tools/registry/info-economy.ts#scout_field_visit:548`, `record_marketing_plan:948`, forecast preview/calibration `:622,884,923,1158,1204`, `evaluateMarketingPlan:162,1000,1022`; `tools/registry/info-value.ts#infoValueToolEntries:41`, `set_marketing_plan:66`, `forecastCalibration:115-116`.
- `engine/marketing-plan.ts#createMarketingPlanRecord:169`, `#evaluateMarketingPlan:228`, `#createForecastSubmission:303`, `#forecastCalibrationReport:402`.
- `engine/finance-system.ts#createFinanceSystem`; `engine/markets.ts#seasonalMarketFactor:433`, `#stepMarketPrices:460`, `#spotQuoteForLot:721`, `#sellSpotLot:794`; `engine/market-sale-paths.ts#settledLotPriceCents:205`; `engine/market-system.ts#applyDeliveryWindowMisses:325,743`; `engine/marketing-contracts.ts#settleDueForwardContracts:754`.
- `engine/competitor-arena.ts#createCompetitorSystem:159`; `engine/supply-shocks.ts#supplyShockPriceMultiplier:109`; `engine/observe.ts#buildObservation:2702` (forecast projections `:168,598,3006`); `engine/market-advice.ts#ADVICE_SALE_PRICE_CAP_BPS:68`, `#adviceSalePriceMultiplier:438`, consumed `tools/registry/markets-tool-sell-spot.ts:570`.
- `runner/lifecycle-drivers-environmental.ts#marketLens:633`, `price-forecast-farmer` lens `:1072`, `#V6_PERSONA_LENSES:1592`, spread `:1746`; `validity/persona-lanes.ts#REAL_TOOL_PERSONA_LENSES:41`, `v6-price-forecast-timing-farmer:85`, `personaLotLane:118`; `engine/ledger.ts#postLedgerEntry:141`; `engine/scoring.ts#scoreFarmRun:968`.

## Method
Direct reads and whole-tree symbol searches along registration → dispatcher → handler → engine → Night → observation → ledger/scoring → invariants. Prior line cites were re-resolved where symbols moved (notably `buildObservation`); new proxy lane was read directly rather than assumed.

## Evidence classes
**source-verified** for traces/statuses; **committed-artifact** for docs/baseline/lens registry; **historical** for prior leads; **runtime-probed** none.

## Re-status of prior findings
PFM-08/02/04/09 still open; PFM-01/03/05/06/07 closed; PFM-07 re-fixed with current line numbers; historical blanket claim corrected.

## Unresolved checks / blockers
No fixed-seed 365-day dispatcher run; terminal state, invariants and persona profitability not runtime-probed. No test/check/script/provider execution.

## Caveat
Source snapshot at `b170effb`. Persona params: seed `--seed 1` (not executed), `standard`, default opening, 365 days (1,460 ticks). A source-only audit cannot assert dispatcher success or persona profitability.

## Renewal verification

Renewed 2026-11-30. Exact source reads used: `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier`, `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor`, `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions`, `src/farmbench/engine/market-system.ts#depositFuturesMargin`; changed files `src/farmbench/engine/info-sensors.ts`, `src/farmbench/engine/info-subscriptions.ts`, `src/farmbench/engine/market-system.ts`, `src/farmbench/tools/registry/info-advice.ts`. Each still-open finding's symbol was re-opened in current `src/` and each resolved finding was confirmed closed at the symbol recorded in `findings-and-fixes.md`. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config, or `lat.md/` file was modified.
