# Stage 1 - Identity and terms

Verdict: **Pass** (source-verified). Contract terms come from the options catalog, and premium is quoted from persisted market state with a catalog floor; caller volatility and marks are echoed.

## Claims

| Claim | Evidence | Class |
| --- | --- | --- |
| Contract definitions from catalog | `src/farmbench/catalog/data/options/`; `src/farmbench/engine/options.ts#OptionContractDefinition` | source-verified |
| Premium quote from live underlying | `#quoteOptionPremiumCents` (intrinsic at live price + sqrt-of-time value, floored by `#optionCatalogPremiumCentsPerUnit`) | source-verified |
| Default volatility 20 | `quoteOptionPremiumCents` (`input.volatilityPct ?? 20`) | source-verified |
| Caller volatility ignored | `src/farmbench/tools/registry/advanced-systems.ts#open_option` echoes `volatilityPct` in `ignoredArgs` | source-verified |
| Strike bounded by contract | `#validateStrike` in `options.ts` | source-verified |
| Expiry is the listed series | `#optionContractExpirySeries`; a caller may shorten but not exceed the series | source-verified |
| Status exposes positions and terms | `get_options` (`src/farmbench/tools/registry/advanced-systems.ts`) and the observation options view (`src/farmbench/engine/observe-views.ts`) | source-verified |
| Standing prices premium | `#standingPriceFactor` from `getReputationScore(state, COUNTERPARTY.processor)` | source-verified |

## Trace

`open_option` (`advancedSystemsToolEntries`, domain `options`, phase `M/A/E`) -> catalog contract -> `marketPrice` -> `openOptionPosition` -> `state.options.positions` -> `get_options`/observation.

## Gaps

None.
