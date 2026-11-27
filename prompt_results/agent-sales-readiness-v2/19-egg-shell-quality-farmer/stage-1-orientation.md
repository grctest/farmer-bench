# Stage 1 — Orientation

Before marketing eggs the agent needs shell quality, housing tier and an egg quote. Current observation exposes a domain status tool and a low-shell alert, but no pre-sale shell/price projection in `buildObservation`.

## What works

- `buildObservation` (`observe.ts:1179`) folds `poultryAlerts` into the observation alerts list (`observe-views.ts:1779`); `poultry.ts:534-538` emits a shell<80 notice ("eggs grade below top price"). [[lat.md/tool-catalog#Observation and memory]]
- `manage_poultry` status (`tools/registry/poultry.ts:128`) publishes each laying batch's `shellQualityPct` and `layMultiplier`; `get_herd_status` and `get_profit_levers` are available with an egg lever (`profit-opportunities.ts:158`).
- `invokeHerdGuide` (`tools/registry/housing.ts:109-118`) publishes the full housing matrix rows, including the `eggPremiumMultiplier`, so the agent can see the advertised range premium (even though it is not paid — stage 4).

## What is broken or missing for an AI agent

- No `saleableLots` field for egg shell quality or an egg-specific engine quote; the generic quote at `observe-views.ts:315-370` uses crop grade discounts and elevator reputation, not the shell multiplier.
- The shell<80 alert (`poultry.ts:534-538`) carries no `enablingTool` pointing at `manage_poultry` or a housing change.
- `get_market_prices` returns the catalog base/engine quote for `eggs` without the shell adjustment, so an agent comparing prices will misestimate the check by up to 50%.

## How to fix

Add an `eggQuality` observation slice with shell %, housing kind, guide premium (if wired), `eggShellQualityMultiplier`, a payable per-dozen quote and an enabling tool for `manage_poultry`/`set_housing`.

## Evidence

- `src/farmbench/engine/observe.ts:1179`, `observe-views.ts:1779,315-370`; `engine/poultry.ts:534-538`; `tools/registry/poultry.ts:128`; `tools/registry/housing.ts:109-118`.
- Probe unavailable (F-07). [[lat.md/livestock#Poultry lifecycle and hatchery]]
