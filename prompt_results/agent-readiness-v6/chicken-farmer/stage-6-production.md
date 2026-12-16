# Stage 6 - Production

Goal: pullet-to-lay timing, photoperiod/molt multipliers, shell quality, egg-unit accrual, feed/water cover, mortality and housing pressure are consumed by the live tick, and actionable alerts are published.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | no separate tool; production is driven by the herd tick and read through `get_herd_status`/`manage_poultry status` | source-verified |
| Reachable | pass | registration is optional and the unregistered baseline accrues eggs without it | source-verified |
| Executed | pass | `productUnitsPerHead` consumes `layerProductionFactor` when `herd.speciesId === 'layer' && herd.poultryCycle !== undefined` (`src/farmbench/engine/livestock-tick-helpers.ts:350, 545-553`) | source-verified |
| Effective | **fail (partial)** | the registered path returns `base x min(1, layingHead/head) x multiplier`, and `multiplier = lightFactor x shellFactor x ageFactor` is capped at 1; the unregistered path returns `base x 1`. Registering therefore can only reduce egg output relative to not registering, and `layerAgeFactor` declines to 0.6 after maturity | source-verified (`src/farmbench/engine/poultry.ts:642-713`; `livestock-tick-helpers.ts:545-560`) |
| Observable / recoverable | pass | `poultryFlockObservation` publishes molt recovery remaining, and `observe-alerts.ts:4243` projects the lay factor | source-verified |
| Settled / durable | pass | egg units persist on the herd and are collected into inventory; mortality settles through `settleMortality` | committed-artifact |

## Trace

- Public read: `get_herd_status` herd detail; `manage_poultry action=status`.
- Registration/availability: `src/farmbench/tools/registry/poultry.ts#poultryToolEntries`; production itself has no tool entry.
- Handler/engine: `src/farmbench/engine/livestock-tick-helpers.ts#productUnitsPerHead` -> `src/farmbench/engine/poultry.ts#layerProductionFactor` -> `layerLayMultiplier`/`layerAgeFactor`.
- Night/scheduler caller: herd tick (`advanceHerdForTick`) and the Night labour pass.
- Persisted state: `HerdState.productUnits`, `poultryCycle.batches[].{phase,photoperiodHours,shellQualityPct,placementYearIndex,placementDay,moltDay,moltYearIndex}`.
- Invariants: `assertPoultryState`.
- Observation: `poultryFlockObservation`, lay multiplier.
- Ledger/NAV: egg inventory and herd value.

## Findings

- **CHK-01 (High)** the opt-in layer program is a strict output tax: every registered factor is `<= 1` while the unregistered flock keeps the full base rate. Fix: either give registered flocks a persistency/health premium above the base or route the unregistered flock through the same age curve so registration is not dominated. See `findings-and-fixes.md`.
