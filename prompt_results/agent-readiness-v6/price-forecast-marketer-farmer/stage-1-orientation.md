# Stage 1 — Orientation (price-forecast marketer farmer)

**Stage verdict: Fully functional (technical).** The price, calendar, cash-bid, weight-class and observation reads are each single registry entries, provider-visible, phase `'*'` or `M/A/E`, and return state-derived values. No runtime probe was executed; all claims are source-verified.

**Recorded context (not probed):** seed example `1`, ruleset `standard`, default opening scenario, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_market_prices` | read, `crop`/`crop_id` aliases | `observeToolEntries` in `src/farmbench/tools/registry/observe.ts:297`; phase `'*'` | read-only projection of `state.market.pricesCents` | consumes prices mutated by `advanceMarketRhythmNight` | exposes current market path | source-verified |
| `manage_markets action=calendar\|bid\|weight` | `action`/`verb`, `crop`/`cropId`/`crop_id`, `species`, `weightKg` | single entry `marketRhythmToolEntries` `src/farmbench/tools/registry/market-rhythm.ts:20`, order 114.0, phase `M/A/E` | `bid` → `cashBidCents(state,crop,seed)` (`src/farmbench/engine/market-rhythm.ts:137`), read-only; `weight` → `weightClassAdvice` (:155) with cattle/hog alias folding; `enable` → `enableMarketRhythm` | `calendar` lists `MARKET_REPORTS` and alert ids; no mutation | unknown action → `VALIDATION_ERROR` with `{action}` | source-verified |
| `get_observation` | paged, read-only, `mode` | `observeToolEntries` order 0; phase `'*'` | `buildObservation` (`src/farmbench/engine/observe.ts:2280`) | `marketRhythm` view at :2541-2549 reports `enabled`, `appliedReports`, `forecastSubjects`, `forecastCount`, `forecastSpreadPct`, `enablingTool` | bounded notices/deadlines; enabling tools | source-verified |

## Complete trace

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:578`) sorts the ordered group arrays once; duplicate names throw in `TOOL_BY_NAME` (:635-644), so no shadow registration is possible. `providerVisibleTools` (:736) hides only `placeholder === true` entries; none of the three orientation tools is a placeholder. `availableToolsForState` (:714) filters by `tool.available`, `tool.prerequisite` and the `LIVESTOCK_ONLY_TOOLS` set (:701); none of these tools is in that set, so a crop-only opening state can call all of them. `invokeTool` (`src/farmbench/runner/dispatcher.ts:832`) computes an idempotency key from name/args/phase/round plus optional `callId`, enforces the round budget, then calls `tool.invoke(state, normalizeToolArgKeys(args), toolContext)` at :1434 with `seed: session.run.seed` (:1422). `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) compiles each declared schema with shared Ajv and rejects unknown keys before the handler.

Handlers mutate no state for orientation; they project persisted truth. The cash bid is seeded (`uniform(seed,'markets.report',day,'bid:'+crop,0)`) and bounded to `[0.98,1.02]` of the current price, so it is a noisy read, not a hidden ground truth. `get_observation.marketReport` discloses forecast subject count and spread, which closes the dated PFM-07 complaint that only two counters were shown. A cash bid is still available only through `manage_markets action=bid`, not as an observation field.

## Findings raised in this stage

- No new blocking finding. Observation still omits a cash-bid field, but the dedicated `bid` action supplies it, so the agent can reach the value through the public surface (PFM-07 closed).
