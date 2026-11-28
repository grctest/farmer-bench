# Verification — price-forecast marketer farmer

**Re-run metadata:** 2026-11-28; current source commit `b22a8a34`. The previous v6 deliverables were committed at `265dcc16`. All 10 deliverable files in this folder were replaced in this re-run. No source, test, config, catalog, golden/reference artifact or `lat.md/` file was modified.

## Documents read (committed-artifact)

- `lat.md/marketing-channels.md`
- `lat.md/events-markets.md`
- `lat.md/information-programs.md`
- `lat.md/finance.md`
- `lat.md/finance-night.md`
- `lat.md/weather.md`
- `lat.md/tool-catalog.md`
- `lat.md/tool-plumbing.md`
- `lat.md/tools.md`
- `lat.md/tool-domains.md`
- `lat.md/navigation.md`
- `lat.md/agent-readiness.md`
- `lat.md/remediation-state.md`
- `lat.md/code-quality-improvements.md`
- `lat.md/state-model.md`
- `lat.md/architecture.md`
- `lat.md/scoring.md`
- `README.md`
- `CHANGELOG.md`
- `docs/reference/scripted-year-baseline.json` (lens-id check)

## Source modules read or symbol-inspected (source-verified)

- `src/farmbench/tools/registry.ts#TOOL_REGISTRY`
- `#providerVisibleTools`
- `#availableToolsForState`
- `#exportToolSchemas`
- `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`
- `src/farmbench/runner/tool-validation.ts#validateToolArgs`
- `src/farmbench/runner/dispatcher.ts#invokeTool`
- `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries`
- `src/farmbench/tools/registry/observe.ts#observeToolEntries`
- `src/farmbench/engine/market-rhythm.ts#cashBidCents`
- `#weightClassAdvice`
- `#supplyShockReadContext`
- `#advanceMarketRhythmNight`
- `#seasonalMarketFactor`
- `src/farmbench/engine/markets.ts#stepMarketPrices`
- `#spotQuoteForLot`
- `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`
- `src/farmbench/engine/market-system.ts#applyDeliveryWindowMisses`
- `src/farmbench/engine/marketing-contracts.ts#settleDueForwardContracts`
- `src/farmbench/engine/marketing-plan.ts#createForecastSubmission`
- `#forecastCalibrationReport`
- `#createMarketingPlanRecord`
- `#evaluateMarketingPlan`
- `src/farmbench/tools/registry/info-economy.ts#infoEconomyToolEntries`
- `src/farmbench/tools/registry/info-value.ts`
- `src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`
- `src/farmbench/engine/observe.ts#buildObservation`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`
- `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`
- `src/farmbench/runner/lifecycle-drivers-environmental.ts:1069,1589`

## Method

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) → `providerVisibleTools` (:736) / `exportToolSchemas` (:802) → `availableToolsForState` (:714) → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/NAV → `assertStateInvariants`. Direct source reads only.
Each prior finding's exact symbol was re-opened; helper callers were searched directly to distinguish live seams from advisory-only helpers. The 2026-11-28 commits `d65e9624` and `b22a8a34` were diffed to attribute recent fixes; none of the open findings below was resolved by those two commits.

## Evidence classes used

Evidence classes: **source-verified** (current `src/` reads), **committed-artifact** (dated `lat.md/`, `README.md`, `CHANGELOG.md`, reference baseline), **historical** (prior audit text kept only as leads). No **runtime-probed** evidence: no dispatcher probe, `bun test`, check chain, script, CLI or live model provider was run. Source-derived arithmetic can establish an impossibility; it cannot establish dispatcher success.

## Re-status of prior findings

- PFM-08 — STILL OPEN (source-verified + committed-artifact). `lifecycle-drivers-environmental.ts:1069` and `:1589` re-read; no persona lane added by the 2026-11-28 commits.
- PFM-02 — STILL OPEN (source-verified). Consumer list re-confirmed by direct symbol search; `scoreFarmRun` (`engine/scoring.ts:968`) reads no calibration field.
- PFM-04 — STILL OPEN (source-verified). Five `'farmbench'` seed fallbacks remain; dispatcher always supplies the run seed, so impact is bounded.
- PFM-09 — STILL OPEN (source-verified). `salePriceEffect:'none'` retained in `supplyShockReadContext`.
- PFM-01/03/05/06/07 — CLOSED (re-verified current). Subject validation, alias parity, once-per-year report steps and advice quality helpers are live; none is an active finding.

## Unresolved checks / blockers

- No fixed-seed 365-day dispatcher run was executed; terminal state, invariants and persona profitability are not runtime-probed.
- No `bun test`, check chain, script, CLI or live provider was run.
- Generic `marketLens`/`herdLens` counterfactuals price a field, not this persona's decision; they cannot establish persona viability.

## Caveat

Source snapshot only. Other agents may edit source in parallel. A source-only audit can establish a defect or an impossibility but cannot assert that a dispatcher path succeeds or that the persona is profitable on a fixed seed.
