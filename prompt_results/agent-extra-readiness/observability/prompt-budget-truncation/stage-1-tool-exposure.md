# Stage 1 - Tool exposure

Are the observe and enabling tools registered, routed, and callable from a fixed-seed scripted run?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| `get_observation` registered | Pass | `tools/registry/observe.ts:315` | source-verified |
| `activate_work_order` registered | Pass | `tools/registry/scheduler.ts:373` | source-verified |
| `repair_machine` registered | Pass | `tools/registry/machinery-repair.ts:47` | source-verified |
| Scripted adapter exists | Pass | `providers/scripted.ts:52` | source-verified |
| Mock adapter exists | Pass | `providers/mock.ts:14` | source-verified |
| Scripted runner uses session context | Pass | `runner/scripted.ts:1371` | source-verified |

## Trace

- The tools an agent would need to act on a deadline are registered, and both deterministic adapters exist for a fixed-seed run.
- A scripted run still drives prompts through `runProviderDay`/`buildDayPrompt`; `runner/scripted.ts` reuses `observationWithSessionContext`, so the same prompt-budget path is exercised.
- This stage is functional; no probe was executed.
