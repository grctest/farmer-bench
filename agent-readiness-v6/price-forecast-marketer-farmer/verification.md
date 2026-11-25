# Verification — price-forecast marketer farmer

## Documents and source read

- Prompt: `prompts/44-price-forecast-marketer-farmer.md` (full).
- Design docs: non-test `lat.md/` inventory and `lat.md/agent-readiness.md`; root `README.md` and `CHANGELOG.md` consulted.
- Source modules read or symbol-verified: `src/farmbench/tools/registry.ts`, `src/farmbench/runner/tool-validation.ts`, `src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/registry-types.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry/observe.ts` (`observeToolEntries`), `src/farmbench/tools/registry/market-rhythm.ts` (`marketRhythmToolEntries`), `src/farmbench/tools/registry/info-advice.ts`, `src/farmbench/tools/registry/info-economy.ts` (`parseForecastVariable` :225, `infoEconomyToolEntries` :1021-1170, marketing-plan tool :935-1017, seed fallback :1145), `src/farmbench/tools/registry/info-value.ts` (`infoValueToolEntries`, alias :30/:55-64), `src/farmbench/tools/registry/markets.ts`, `markets-tool-sell-spot.ts`, `logistics.ts`, `market-channels.ts`, `src/farmbench/engine/info-state.ts` (`ForecastVariable` :128, `isPriceForecastVariable` :169), `src/farmbench/engine/marketing-plan.ts` (`forecastCalibrationReport` :398, `cachedPriceResolver` :103, `evaluateMarketingPlan` :224-283, `createForecastSubmission`), `src/farmbench/engine/market-rhythm.ts` (`advanceMarketRhythmNight`, supply-shock context :214-223), `src/farmbench/engine/markets.ts` (`stepMarketPrices`, `seasonalMarketFactor`, `spotQuoteForLot`, `sellSpotLot`), `src/farmbench/engine/market-sale-paths.ts` (`settledLotPriceCents`), `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/marketing-contracts.ts`, `src/farmbench/engine/observe.ts` (`buildObservation` :894-896, :1308-1310), `src/farmbench/engine/competitor-arena.ts`, `src/farmbench/engine/supply-shocks.ts`, `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/runner/difficulty.ts` (`forecastSkillPct`, config-only).

## Evidence classes used

- **source-verified** for the live price-forecast path, validation, deterministic replay, read-only calibration/coherence, observation limits and input-cost-only shocks.
- **committed-artifact** for published profitability flags.
- **historical** for prior v4 material used only as leads.
- No claim is labelled **runtime-probed**.

## What was not run

No `bun test`, full check chain, CLI commands, scripts, dispatcher probes, or live providers were executed. No seed/ruleset/opening scenario was played.

## Caveats and unresolved checks

- A parallel remediation stream (A1–A16) may have changed source after this snapshot; re-check before treating PFM-02/04/07/09 as open.
- Persona economics (PFM-08), exact deterministic replay parity across cross-year targets, and shock/competitor price effects are unresolved without a runtime probe.
