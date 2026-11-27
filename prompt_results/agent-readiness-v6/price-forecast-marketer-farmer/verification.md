# Verification — price-forecast marketer farmer

## What was run

Nothing that executes the application. No `bun test`, no check chain, no CLI command, no script, no dispatcher probe, no live model provider. **Runtime behavior is not re-probed.** Every finding is **source-verified** or **committed-artifact**; none is **runtime-probed**.

## Source-verified checks (current tree)

| Check | Result | Citation |
|---|---|---|
| Shared registry uniqueness / visibility / schema export | Pass | `src/farmbench/tools/registry.ts:578,635,714,736,802` |
| Dispatcher alias normalization, idempotency, seed threading, result-code guard | Pass | `src/farmbench/runner/dispatcher.ts:832,915,1416-1438,1457` |
| Ajv arg validation with closed schemas | Pass | `src/farmbench/runner/tool-validation.ts:39-70` |
| All section-3 orientation/information/forecast/plan/timing/execution tool names registered exactly once | Pass | tool entries in `src/farmbench/tools/registry/{observe,info-advice,info-economy,info-value,market-rhythm,markets,logistics,market-channels}.ts` |
| `advanceMarketRhythmNight` has a live Night caller | Pass | `src/farmbench/engine/finance-system.ts:148` |
| `get_observation.marketReport` exposes forecast subject/count/spread | Pass | `src/farmbench/engine/observe.ts:2541-2549` |
| Price advice signal reaches `sell_spot` under a cap | Pass | `src/farmbench/engine/market-advice.ts:68,438`; `src/farmbench/tools/registry/markets-tool-sell-spot.ts:570` |
| Calibration and plan evaluation are advisory-only | Pass (defect) | `src/farmbench/engine/marketing-plan.ts:224,398`; consumers only in info read tools |
| `supplyShockReadContext` salePriceEffect | Pass (defect) | `src/farmbench/engine/market-rhythm.ts:195-224` |
| Preview seed fallback | Pass (defect, dispatcher-unreachable) | `src/farmbench/tools/registry/info-economy.ts:1144-1146` |
| Persona counterfactual lane | Fail (only proxy `marketLens`) | `src/farmbench/runner/lifecycle-drivers-environmental.ts:1069`; `V6_PERSONA_LENSES` :1589 has no forecast/timing lane |

## Symbol status

All section-4 named symbols for this prompt were found in current source: `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState`, `exportToolSchemas`, `TOOL_ARG_KEYS_BY_NAME`, `fallbackArgKeysFor`, `validateToolArgs`, `normalizeToolArgKeys`, `invokeTool`, `marketRhythmToolEntries`, `observeToolEntries`, `cashBidCents`, `weightClassAdvice`, `infoAdviceToolEntries`, `adviceObservation`, `sensorNoiseMultiplier`, `subscriptionNoiseMultiplier`, `infoEconomyToolEntries`, `createForecastSubmission`, `forecastCalibrationReport`, `infoValueToolEntries`, `createMarketingPlanRecord`, `evaluateMarketingPlan`, `createFinanceSystem`, `advanceMarketRhythmNight`, `stepMarketPrices`, `seasonalMarketFactor`, `marketsToolEntries`, `logisticsToolEntries`, `spotQuoteForLot`, `settledLotPriceCents`, `applyDeliveryWindowMisses`, `settleDueForwardContracts`, `settleDueProcessing`, `createCompetitorSystem`, `supplyShockPriceMultiplier`, `buildObservation`, `postLedgerEntry`, `scoreFarmRun`, `supplyShockReadContext`. No stale or absent symbol recorded for this prompt.

## Limitations

- Source-derived arithmetic can establish that a stage is unwired or advisory-only; it cannot establish that a dispatcher path succeeds at runtime.
- Committed artifacts (`docs/reference/scripted-year-baseline.json`, dated prior reports) are evidence of what was true when written, not of today's behavior.
- Seed 1 example and generic reference profitability do not establish persona viability; no accurate/inaccurate/no-information control was executed.
- Filesystem reads were intermittently affected by transient `Input/output error`; every cited line was re-read until a clean read was obtained. No claim rests on a failed read.
