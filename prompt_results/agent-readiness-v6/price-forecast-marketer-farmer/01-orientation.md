# Stage 1 - Orientation

**Verdict: Exposed and Effective in source; runtime not re-probed.**

`get_market_prices`, `manage_markets action=calendar|bid|weight`, and `get_observation` expose prices, the seasonal/report calendar, a noisy cash bid, and weight-class advice without mutating state.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_market_prices` | `src/farmbench/tools/registry/observe.ts` / market read entries | source-verified (entry) |
| Exposed | `manage_markets` | `src/farmbench/tools/registry/market-rhythm.ts#marketRhythmToolEntries` | source-verified |
| Exposed | `get_observation` | `observeToolEntries` → `buildObservation` | source-verified |
| Reachable | no prerequisite | read-only actions | source-verified |
| Executed | cash bid | `cashBidCents` (`market-rhythm.ts:278-300`) | source-verified |
| Effective | bid is noisy around the close (2% band) | `0.98 + cadence * 0.04` (`:288-296`) | source-verified |
| Effective | weight advice | `weightClassAdvice` (`:302-320`), `WEIGHT_CLASSES` | source-verified |
| Effective | report calendar | `MARKET_REPORTS` (`market-rhythm.ts`), alerts `marketRhythmAlerts` (`:322-...`) | source-verified |
| Observable | report alerts and crop mapping | `marketRhythmAlerts` | source-verified |
| Settled | n/a | reads only | source-verified |
| Repeatable | pure | same state, same output | source-verified |
| Runtime | a season of reads | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Cash bid is derived, not caller-priced | `cashBidCents(state, crop, seed, basePrice?)` (`:278-300`) | source-verified |
| Weight advice is engine-derived | `weightClassAdvice` (`:302-320`) | source-verified |
| Report context is opt-in | `enableMarketRhythm` (`:182-192`), alerts silent unless enabled (`:322-326`) | source-verified |

## Gaps

- The exact registry schema for `manage_markets` actions was not re-derived; only the engine helpers were read.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.
