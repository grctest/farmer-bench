# Benchmark Runner

| File | Implemented feature |
| --- | --- |
| [dispatcher.ts](./dispatcher.ts) | Coordinates provider turns, tool calls, observations, and phase progression. |
| [dispatcher-scripted.ts](./dispatcher-scripted.ts) | Runs scripted actions through the simulation and dispatcher path. |
| [scripted.ts](./scripted.ts) | Parses and executes deterministic scripted farm actions. |
| [results.ts](./results.ts) | Defines and persists normalized run score/result records. |

The runner is the boundary between provider responses, the agent-facing tool layer, engine lifecycle, and persisted outcomes. Scripted execution supports deterministic validation; it is not itself a leaderboard evaluation.

**Plan fit:** M6, M9, and M10 in [Plan 18](../../../plans/18-programming-todo-plan.md), plus [Plan 12 §§3–4](../../../plans/12-architecture.md) and [Plan 17 §§6–8](../../../plans/17-implementation-spec.md). Season orchestration, full model reports, and complete N×M evaluation remain outstanding per the progress tracker.
