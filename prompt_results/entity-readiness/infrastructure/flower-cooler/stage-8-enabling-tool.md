# Stage 8 — The cooler as an enabling tool


**Verdict: Not functional (source-verified).**

## Evidence matrix

| Claim | Evidence class | Source |
|---|---|---|
| `availableToolsForState` has no cooler gate | source-verified | tools/registry.ts (no cooler predicate) |
| `buildObservation` has no cooler view | source-verified | observe-views.ts:1505-1604 (no cooler/capacity/setpoint/load projection) |
| Sale/grade tools do not require a working cooler | source-verified | market-channels.ts, markets.ts sale tools (no cooler precondition) |

## Trace

An agent can grade and sell bunches with no cooler at all: `hold_flowers` is optional and its output is not a precondition of `sell_spot`/market-channel sales. There is no tool that refuses a warm, over-capacity or failed store, and no observation of cooler load or setpoints. This is the **F-C3 (High)** enabling-tool gap named in the prompt; the exact fix sites are `tools/registry.ts#availableToolsForState` and `engine/observe.ts#buildObservation` (via a new cooler view).
