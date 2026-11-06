# Benchmark Runner

| File                                               | Implemented feature                                                          |
| -------------------------------------------------- | ---------------------------------------------------------------------------- |
| [dispatcher.ts](./dispatcher.ts)                   | Coordinates provider turns, tool calls, observations, and phase progression. |
| [dispatcher-scripted.ts](./dispatcher-scripted.ts) | Runs scripted actions through the simulation and dispatcher path.            |
| [scripted.ts](./scripted.ts)                       | Parses and executes deterministic scripted farm actions.                     |
| [results.ts](./results.ts)                         | Defines and persists normalized run score/result records.                    |

The runner is the boundary between provider responses, the agent-facing tool layer, engine lifecycle, and persisted outcomes. Scripted execution supports deterministic validation; it is not itself a leaderboard evaluation.

The `farmbench run` CLI defaults to the dispatcher no-op driver. Its `--driver scripted_farm_year` option runs the limited crop-and-layer script in `scripted.ts`, rotating the single field between early corn and soybeans by crop year, and produces a farm score for regression inspection. The script repairs breakdown-paused crop work and retries cancelled harvests. `--years` selects a positive horizon for either driver. The no-op driver stops early if bankruptcy occurs. These are not the complete canonical lifecycle-driver set and do not call a model provider.

`runScriptedFarmYears(seed, years, 'direct')` invokes the same registered tool handlers and tick systems without dispatcher envelopes. Tests compare its state hash with dispatcher-backed runs, including the two-year corn/soybean rotation; it does not bypass engine rules or represent an additional benchmark driver.

**Plan fit:** M6, M9, and M10 in [Plan 18](../../../plans/18-programming-todo-plan.md), plus [Plan 12 §§3–4](../../../plans/12-architecture.md) and [Plan 17 §§6–8](../../../plans/17-implementation-spec.md). Multi-field/crop coverage, dairy and apiary integration, canonical driver calibration, season orchestration, full model reports, and complete N×M evaluation remain outstanding per the progress tracker.
