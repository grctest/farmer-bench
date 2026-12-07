# Stage 1 — Orientation

Tools: `get_specialty_terms`, `get_crop_guide`, `get_input_market`, `get_field_status`, `get_profit_levers` (all `*`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Read tools registered in the info/observability groups | source-verified | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `src/farmbench/tools/registry/observability.ts` |
| Reachable | Phase-free (`*`), no prerequisite | source-verified | `src/farmbench/tools/registry.ts#availableToolsForState` |
| Executed | Pure projections; no mutation | source-verified | `src/farmbench/engine/observe.ts#buildObservation` |
| Effective | Input read exposes refuge terms and in-transit exposure; specialty terms expose programme documents | source-verified | `lat.md/marketing-channels.md#In-transit exposure and refuge terms` |
| Observable/recoverable | Alerts name enabling tools | source-verified | `src/farmbench/engine/observe-alerts.ts#noticeEnablingTool` |
| Settled/durable | N/A | — | — |
| Repeatable/economical | N/A | — | — |

## Trace

- **Tool/schema:** read-only; no caller economics.
- **Registration/availability:** `*` phase, provider-visible.
- **Handler:** observation builders.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** none.
- **Observation/alert:** the discovery surface itself.
- **Ledger/NAV:** none.
- **Source symbol:** `src/farmbench/engine/observe-views.ts`, `src/farmbench/tools/registry/market-input-read.ts#inputMarketExtras`.

## Verdict

Fully functional as discovery. Reference guidance is not proof of this farm's economics.
