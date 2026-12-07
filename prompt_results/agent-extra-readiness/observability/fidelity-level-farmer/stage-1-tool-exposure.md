# Stage 1 - Tool exposure

Is the observe tool registered, routed by the dispatcher, and callable from a fixed-seed run?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| `get_observation` registered | Pass | `tools/registry/observe.ts:315` | source-verified |
| Dispatcher routes reads through projection | Pass | `runner/dispatcher.ts:962-968` | source-verified |
| Session carries an observability level | Pass | `dispatcher.ts:469-472`, `245` | source-verified |
| Four levels accepted by session | Pass | `providers/session.ts` `ProviderDayOptions`; `observability.ts:22-27` | source-verified |
| `missing` reachable from scenario library | No | `runner/scenario-library.ts:789-792` maps `missing` -> `full` | source-verified |

## Trace

- The observe tool is registered and read-only; the dispatcher only projects read-only tools (`isReadOnlyTool`, `dispatcher-transcript.ts:69-70`).
- The session resolves its level from options or `runConfig.observability`, defaulting to `full`.
- The fidelity level is a run-level knob. The provider session and dispatcher accept all four values, but the scenario-library three-level vocabulary (`full|noisy|delayed`) maps `missing` to `full`, so a normal scenario run cannot exercise `missing` (F-10-04, Low).
