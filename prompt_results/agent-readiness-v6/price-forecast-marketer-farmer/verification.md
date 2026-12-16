# Verification - price-forecast-marketer-farmer

## Method

- Evidence order: current source under `src/farmbench` first; `lat.md/` design context and the prompt's current-implementation notes as leads only.
- No prior audit report was used to establish status.
- Loop traced: `TOOL_REGISTRY` -> `providerVisibleTools`/`exportToolSchemas` -> `availableToolsForState` -> `validateToolArgs`/`normalizeToolArgKeys` -> `invokeTool` -> handler -> engine mutation -> Night -> observation -> ledger/NAV -> invariants.
- Runtime: **not probed**. No dispatcher run, no `bun test`, no check chain, no live provider. A minimal fixed-seed probe was not authorized.
- Recorded basis for any hypothetical run: seed `1`, ruleset `realism_v1`, default opening scenario, 365 days / 1,460 ticks.

## What is proven

| Claim | Class |
|---|---|
| `submit_forecast` trims to 500 while `assertForecasts` rejects >400 | source-verified |
| `evaluateMarketingPlan` reads no price and no sale outcome | source-verified |
| `advanceMarketRhythmNight` is called from `createFinanceSystem` and is opt-in | source-verified |
| `settledLotPriceCents`, `applyDeliveryWindowMisses`, `settleDueForwardContracts` are live at sale/Night | source-verified |
| Forecast accuracy does not change any settlement variable | source-verified (no caller found) |

## What is not proven

- That a dispatcher call to `submit_forecast` succeeds end-to-end (runtime).
- That the persona is profitable on any seed; the economic lens is unproven by construction until PFM-08 is addressed.
- Prior audit finding ids other than the ones named in the prompt are historical only.

## Reproduce a probe (if later authorized)

1. Fixed seed 1, realism ruleset, 365-day horizon.
2. Submit 401 price forecasts for a quoted crop across phases, then end the phase.
3. Observe the invariant error from `assertForecasts`; with the fix, observe exactly 400 retained and a successful tick.
