# 44 Verification — scope and limits

## Compliance

No bash/shell, tests, lint, typecheck, `lat check`, scripts, or providers were used. Tools: read/glob/grep/lat_locate (headings not found via locate; direct `lat.md/` reads used), write only under `prompt_results/agent-readiness-v6/price-forecast-marketer-farmer/`. No source/tests/catalogs/config/`lat.md/`/prompts modified. **Runtime not re-probed** — no claim asserts a dispatcher path succeeds at runtime. Labels: source-verified (trace/grep), historical (PFM-07/PFM-08 prior IDs), committed-artifact (README reference-seed profitability — context only).

## Trace performed

Registry → dispatcher (`invokeTool`, `validateToolArgs`/`normalizeToolArgKeys`, idempotency) → `get_market_prices`/`manage_markets` (`market-rhythm.ts` tool + engine) → `get_advice` staging + `advanceAdviceNight` + `adviceTopicTruth`/`adviceSalePriceMultiplier` → sensors/subscriptions catalogs and noise multipliers → `submit_forecast`/`forecastCalibrationReport`/`marketClosesForDay` replay → marketing-plan create/evaluate → Night composer slot (`finance-system.ts:201` market rhythm; :199 advice) → `stepMarketPrices`/`seasonalMarketFactor` → `sell_spot` full handler → `sign_marketing_contract`/`settleDueForwardContracts`/`settleDueCollections` → `schedule_delivery`/`haul_load` (entry-level)/`settle_elevator` → `applyDeliveryWindowMisses` → observation `buildObservation` forecast projection → ledger/scoring signatures (`postLedgerEntry` ledger.ts:147, `scoreFarmRun` scoring.ts:1033 — located; full bodies not line-audited).

Caller-verified by grep: `advanceMarketRhythmNight` (finance-system only), `enableMarketRhythm` (tool + dispatcher session), `advanceAdviceNight` (finance-system), `applyDeliveryWindowMisses`/`settleDueForwardContracts`/`settleDueProcessing` (market-system :427-431), `createCompetitorSystem` (facade:317), `supplyShockPriceMultiplier` (input/scheduler/machinery consumers; salePriceEffect none for crops).

## Limits

1. `haul_load` and direct-channel handlers were verified at entry + lat/grep level, not full line trace (scope guardrail: contract mechanics out of depth except timing).
2. Generated fallback schemas (no declared schema on `manage_markets`, `submit_forecast`, plan tools) could not be fully enumerated from TS lists; Exposed-gate verdicts rest on handler-read keys vs TS fallback lists read, same caveat as 43 F43-5. The long-line `input-schema-fallbacks.json` was not used as proof.
3. Replay-divergence (F44-1) is structural/source-derived: live catalog bases (`scenario.ts:779`) vs replay defaults is a code-path fact; magnitude in any specific seed was not probed.
4. No committed artifact was treated as current-behaviour proof.

## Proposed probes (not run, operator authorization required)

F44-1: assert forecast scored actual == live close on catalog-seeded market (incl. report day). F44-2: three-arm fixed-seed lane (accurate/inaccurate/no-info, report-day+1 Evening sale). F44-3: soybean advice grounding. F44-4: report step persistence across two closes. Each with seed/ruleset/opening/horizon recorded.

## Verdict restated

**Partially functional.** Technical: partial (execution/info live; forecast scoring + corn-only advice defective). Economic: not established (PFM-08 lane absent; accuracy has no direct cash seam beyond 1%-capped corn advice).
