# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree.

## Method

- **Source-first static audit.** Read `lat.md/*.md` (non-test), `README.md` and `CHANGELOG.md`, then resolved every prompt-cited `src/...#symbol` anchor in current source.
- **No runtime probe.** No `bun test`, no full check chain, no live model provider, no fixed-seed dispatcher run (a probe requires explicit operator authorization, which was not given).
- **No source/test/catalog/lat.md modifications.** Only `prompt_results/agent-readiness-v6/price-forecast-marketer-farmer/` stage/report files were written; `prior/` and `probes/` (absent) were untouched.
- **Evidence classes:** `source-verified` for all current claims; `historical` for resolved finding IDs (PFM-01/03/07) traced from prior reports; `committed-artifact` only for the existing `ux_playwright/specs/scenario-prompts/44-price-forecast-marketer-farmer.e2e.ts` context; **no `runtime-probed` claims**.
- **Seed / ruleset / opening / horizon:** no run executed → none claimed. Canonical opening is `realism_v1` with `$100,000` cash and a 365-day horizon (`src/farmbench/engine/scenario.ts`), seed caller-supplied.

## Source symbol anchors (prompt-cited)

| Anchor | File present | Symbol present | Exported | Note |
|---|---|---|---|---|
| `src/farmbench/tools/registry.ts#TOOL_REGISTRY` | yes | yes | yes | duplicate names throw at construction |
| `src/farmbench/tools/registry.ts#providerVisibleTools` | yes | yes | yes | admitted set incl. aliases |
| `src/farmbench/tools/registry.ts#availableToolsForState` | yes | yes | yes | phase + state predicate |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | provider schema view |
| `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | yes | yes | yes | |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | yes | |
| `src/farmbench/runner/tool-validation.ts#validateToolArgs` | yes | yes | yes | closed schema + ignored-arg policy |
| `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` | yes | yes | yes | snake↔camel mirroring |
| `src/farmbench/runner/dispatcher.ts#invokeTool` | yes | yes | yes | budget, idempotency, invariants |
| `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` | yes | yes | yes | |
| `src/farmbench/tools/registry/observe.ts#observeToolEntries` | yes | yes | yes | |
| `src/farmbench/engine/market-rhythm.ts#cashBidCents` | yes | yes | yes | |
| `src/farmbench/engine/market-rhythm.ts#weightClassAdvice` | yes | yes | yes | |
| `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` | yes | yes | yes | |
| `src/farmbench/engine/info-network.ts#adviceObservation` | yes | yes | yes | |
| `src/farmbench/engine/info-sensors.ts#sensorNoiseMultiplier` | yes | yes | yes | |
| `src/farmbench/engine/info-subscriptions.ts#subscriptionNoiseMultiplier` | yes | yes | yes | |
| `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries` | yes | yes | yes | |
| `src/farmbench/engine/marketing-plan.ts#createForecastSubmission` | yes | yes | yes | |
| `src/farmbench/engine/marketing-plan.ts#forecastCalibrationReport` | yes | yes | yes | |
| `src/farmbench/tools/registry/info-value.ts#infoValueToolEntries` | yes | yes | yes | |
| `src/farmbench/engine/marketing-plan.ts#createMarketingPlanRecord` | yes | yes | yes | |
| `src/farmbench/engine/marketing-plan.ts#evaluateMarketingPlan` | yes | yes | yes | |
| `src/farmbench/engine/finance-system.ts#createFinanceSystem` | yes | yes | yes | |
| `src/farmbench/engine/market-rhythm.ts#advanceMarketRhythmNight` | yes | yes | yes | |
| `src/farmbench/engine/markets.ts#stepMarketPrices` | yes | yes | yes | |
| `src/farmbench/engine/markets.ts#seasonalMarketFactor` | yes | yes | yes | |
| `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | yes | yes | yes | |
| `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries` | yes | yes | yes | |
| `src/farmbench/engine/markets.ts#spotQuoteForLot` | yes | yes | yes | |
| `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` | yes | yes | yes | |
| `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses` | yes | yes | yes | |
| `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts` | yes | yes | yes | |
| `src/farmbench/engine/market-system.ts#settleDueProcessing` | yes | yes | **no** | internal helper called by `createMarketSystem` (not a defect) |
| `src/farmbench/engine/competitor-arena.ts#createCompetitorSystem` | yes | yes | yes | |
| `src/farmbench/engine/supply-shocks.ts#supplyShockPriceMultiplier` | yes | yes | yes | |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | balanced + onceKey |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | |
| `src/farmbench/engine/info-sensors.ts#publishedSensorNoiseMultiplier` | yes | yes | yes | |
| `src/farmbench/engine/info-sensors.ts#duplicateActiveSensor` | yes | yes | yes | |
| `src/farmbench/engine/info-subscriptions.ts#pruneExpiredSubscriptions` | yes | yes | yes | |
| `src/farmbench/engine/market-system.ts#depositFuturesMargin` | yes | yes | yes | |

**Result: 43/43 prompt-cited anchors resolve.**

## Tool-surface trace coverage

Public tools traced end-to-end (schema → registration/availability → handler → engine → Night → observation → ledger/NAV → invariants):

- Orientation: `get_market_prices`, `manage_markets` (`calendar|bid|weight`), `get_observation`
- Information: `get_advice`, `buy_sensor`, `subscribe`, `get_subscriptions`, `get_value_of_information`
- Forecasts: `submit_forecast`, `get_forecast_calibration`
- Plans: `record_marketing_plan`, `set_marketing_plan`, `get_marketing_plan`
- Timing: `manage_markets` (`enable`), `advanceMarketRhythmNight`, `stepMarketPrices`, `seasonalMarketFactor`
- Execution: `sell_spot`, `sign_marketing_contract`, `schedule_delivery`, `haul_load`, `settle_elevator`, `sell_direct`
- Profit: ledger postings, `settleDueCollections`, `settleDueForwardContracts`, `applyDeliveryWindowMisses`, `computeNav`, `scoreFarmRun`

## lat.md references consulted

`lat.md/lat.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/information-programs.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/weather.md`, `lat.md/provenance-integrity.md`, plus `README.md` and `CHANGELOG.md`.

## What was NOT verified

| Item | Reason |
|---|---|
| Fixed-seed 365-day dispatcher run (seed 1 or any other) | Probe requires explicit operator authorization; not given. |
| Full unit/integration test suite | Prompt forbids `bun test` / full check chain. |
| Live provider/tool-call trace | Prompt forbids live provider. |
| Profitability of the persona | No run; source shows no forecast-accuracy payoff (PFM-02). |
| Runtime behaviour of any handler | Source read only; no `runtime-probed` label used. |

## Correction to the prior report

The prior report's "Not verifiable — 43/43 anchors resolve, no probe" stands as to the missing run, but the earlier F-01 ("settleDueProcessing not exported") was a false positive for an internal helper. Also, the implementation note that "PFM-01 is still open" is stale: current source sets `FORECAST_SUBMISSION_LIMIT = 400` and caps both arrays to it, so PFM-01 is **resolved**.

