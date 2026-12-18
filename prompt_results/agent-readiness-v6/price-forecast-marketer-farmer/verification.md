# Verification — price-forecast marketer farmer

## Method

1. Read the prompt file `prompts/scenario-prompts/44-price-forecast-marketer-farmer.md` in full.
2. Read all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treated `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the implementation map and all `lat.md` files as **intent**, not proof of runtime behavior. Did not read `plans/` or `deferred/`.
3. Re-derived reality from current source starting at `TOOL_REGISTRY`, then `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` / `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool`, then handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched for callers of every named helper.
4. Consulted prior reports only as historical leads (the target folder was empty; prompt-supplied PFM IDs were treated as historical).
5. **No tests, no test harness, no CI, no model provider, no dispatcher execution.** The optional fixed-seed public-dispatcher probe was skipped per operator instruction. Every material claim is therefore `source-verified` (or `source-verified (arithmetic)`), never `runtime-probed`.

## Evidence class legend

| Class | Meaning | Used here |
|---|---|---|
| source-verified | Read directly from current source symbols on disk | Yes |
| source-verified (arithmetic) | Arithmetic over published source constants; proves bounds/impossibilities, not runtime success | Yes |
| committed-artifact | Dated committed evidence | No |
| runtime-probed | Result of an executed dispatcher call | No |
| historical | Prior-audit/prompt lead, not current proof | Yes (PFM IDs, seed 1 example) |

## Recorded context

| Item | Value |
|---|---|
| Seed | No run executed; `1` is the prompt's example only |
| Ruleset | `realism_v1` (`src/farmbench/engine/run-config.ts#233`) |
| Opening | `buildStartingState` with shipped catalogs: one 40-acre leased field, 10,000,000c opening cash, no grain lots, market from `createMarketState` (`engine/scenario.ts#540–799`) |
| Horizon | 365 days × 4 phases = 1,460 ticks; `SessionOptions.horizonEndAbsoluteDay` supplies the attempt horizon (`runner/dispatcher.ts#461`) |
| Runtime | Not re-probed |

## Gate verification matrix

| Gate | What was checked | Result |
|---|---|---|
| Exposed | One registry entry per tool; `TOOL_BY_NAME` duplicate throw; no `placeholder:true`/`agentSafe:false` in the registry group files; phase/domain correct | Pass (source-verified) |
| Schema | Generated closed schemas in `input-schema-fallbacks.json` plus explicit schemas where needed (notably `get_advice`); alias parity for `set_marketing_plan` | Pass (source-verified); doc drift PFM-15 |
| Reachable | `providerVisibleTools`, `availableToolsForState`, phase filters, no hidden prerequisites for the persona tools; `createSession` stamps market rhythm | Pass (source-verified) |
| Executed | Handlers route to live engine helpers; dispatcher validation/idempotency/rollback path inspected; no batch rollback by design | Pass (source-verified) |
| Effective | Engine-owned quote/settlement; caller-price rejection; grade/unit re-derivation; advice cap; report step applied | Pass (source-verified); cap-decoupling PFM-12 |
| Observable | Observations, notices, alerts, deadlines, opportunities, enabling tools, specific rejection codes | Pass (source-verified); generic `INVARIANT_VIOLATION` at cap PFM-09 |
| Settled/durable | Ledger balance check, once keys, receipt replay guard, inventory consumption, cash/NAV reconciliation, 365-day info dating | Pass (source-verified) |
| Repeatable/economical | Second-cycle paths and guard failures fail safely; **no fixed-seed accurate-vs-inaccurate report-day lane**; runtime probe seams absent | Fail (source-verified) PFM-08, PFM-14; economics PFM-12 |

## Symbol-level checks

| Symbol | Check | Result |
|---|---|---|
| `tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#availableToolsForState`, `#exportToolSchemas` | Duplicate throw at 908–917; admission at 962–969; state filter at 1054–1088; schema export at 1157+ | source-verified pass |
| `tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`, `#fallbackArgKeysFor`; `registry-types.ts#normalizeToolArgKeys`; `runner/tool-validation.ts#validateToolArgs` | Generated JSON contains all persona tool keys; alias expansion/mirroring inspected | source-verified pass |
| `runner/dispatcher.ts#invokeTool` | Guard order, idempotency key, three-strike lock, invariant catch at 1618–1639 | source-verified pass; PFM-09 rejection path |
| `tools/registry/market-rhythm.ts#marketRhythmToolEntries`; `engine/market-rhythm.ts#cashBidCents`, `#weightClassAdvice` | Action schemas; lot-anchored bid; persisted herd weight; bushel-only guards | source-verified pass |
| `tools/registry/info-advice.ts#infoAdviceToolEntries`; `engine/info-network.ts#adviceObservation`; `info-sensors.ts#publishedSensorNoiseMultiplier`, `#duplicateActiveSensor`; `info-subscriptions.ts#pruneExpiredSubscriptions` | Fidelity chain, hidden-truth omission, live callers, positive-cost enforcement | source-verified pass |
| `tools/registry/info-economy.ts#infoEconomyToolEntries`; `engine/marketing-plan.ts#createForecastSubmission`, `#forecastCalibrationReport` | Validation, 400 retention, recorded-close scoring, no live replay fallback | source-verified pass; PFM-09/PFM-10/PFM-16 |
| `tools/registry/info-value.ts#infoValueToolEntries`; `engine/marketing-plan.ts#createMarketingPlanRecord`, `#evaluateMarketingPlan` | Alias parity, revision identity, acreage/share validation, outcome-free grading | source-verified pass; PFM-11 |
| `engine/finance-system.ts#createFinanceSystem`; `engine/market-rhythm.ts#advanceMarketRhythmNight`; `engine/markets.ts#stepMarketPrices`, `#seasonalMarketFactor` | Night caller at line 187; phase gate at 140; once-per-year marker; mean-reverting step | source-verified pass; PFM-13 |
| `tools/registry/markets.ts#marketsToolEntries`; `tools/registry/logistics.ts#logisticsToolEntries`; `engine/markets.ts#spotQuoteForLot`; `engine/market-sale-paths.ts#settledLotPriceCents` | Quote/settlement parity, grade caps, caller-price rejection, inventory consumption | source-verified pass |
| `engine/market-system.ts#applyDeliveryWindowMisses`; `engine/marketing-contracts.ts#settleDueForwardContracts`; `engine/market-system.ts#settleDueProcessing` | Night callers at market-system.ts#548–552; penalties/receivables/once keys | source-verified pass |
| `engine/competitor-arena.ts#createCompetitorSystem`; `engine/supply-shocks.ts#supplyShockPriceMultiplier`; `engine/observe.ts#buildObservation`; `engine/ledger.ts#postLedgerEntry`; `engine/scoring.ts#scoreFarmRun` | Live market context, forecast projections, balanced postings, NAV durability | source-verified pass |
| `validity/persona-lanes.ts`, `validity/runtime-reprobe.ts` | Lane steps, transform, horizon, probe seams | source-verified fail: PFM-08, PFM-14, PFM-17 |

## What this audit does **not** establish

- That any fixed seed (including seed 1) reaches a profitable terminal NAV for this persona. [not verified]
- That a live dispatcher path succeeds for any of the traced calls. [runtime not re-probed]
- That the report-day step direction or realized yield on a given seed favors selling. [not verified]
- That generic reference profitability transfers to this narrow strategy. [not verified]

## Deliverable inventory

- `README.md` — index, verdict, context, counts, resolved section
- `stage-1-orientation.md` … `stage-7-profit.md` — one document per section-3 stage, each with evidence matrix and complete trace
- `findings-and-fixes.md` — 10 open findings with exact file/symbol fixes and positive/negative regressions, plus resolved subsection
- `verification.md` — this file
