# Orientation

## Scope

Do observation tools surface the state and enabling tools before any mutation is attempted?

## What works

- **Single observation projection.** `src/farmbench/engine/observe.ts#buildObservation` (line 5509) is the live agent view; `get_observation` is served through `src/farmbench/tools/registry/observe.ts` and is built per round by the provider loop (`providers/session.ts:766-800`). The seed-1 probe returned `OK` with 62 top-level keys including `fields`, `herds`, `storage`, `workOrders`, `alerts`, `deadlines`, `readiness`, `pendingInputs`, `opportunities`, `capabilities`, `stateHash` and `navBasis` (P1).
- **Enabling-tool hints are actually published.** The observation payload carries `enablingTool` hints in 18 top-level sections (P1), matching the documented convention (e.g. `lat.md/tools.md#Observations`). A fresh session already sees field state (acres, feet, soil water, temperature, trafficability) before touching a tool.
- **The callable tool set is narrowed before the agent sees it.** `providerVisibleTools` publishes 533 tools; 520 are callable in the morning phase (350 mutating, 183 read-only). `availableTools` is what the provider prompt consumes (`providers/session.ts:766-773`), and an unknown name returns `NOT_FOUND` (P5).
- **Input schemas are complete.** `schemaRolloutReport()` reports 526 registered tools: 111 hand-written, 415 generated, **0 permissive, 0 unknown** (P5). `toolSchemaStatus` and `schemaRolloutReport` have live callers in `runner/tool-validation.ts` and `tools/registry/observe.ts:393`.
- **No hidden-state shortcut.** The `buildObservation` comment and `tools.md` say the view is the only projection; the audit found no operator-only fields in the payload.

## What is broken or missing for an AI agent

- **Alias tools are outside schema-rollout reporting.** `providerVisibleTools()` returns 533 entries while `schemaRolloutReport()` covers the 526 `TOOL_REGISTRY` entries; 7 provider-visible aliases (`request_consultation`, `get_field_weather`, `get_planting_thermal_advice`, `get_rain_exposure`, `pause_spray`, `resume_spray`, `set_field_layout`) are absent from `schemaRolloutReport`/`toolSchemaStatus` (P7). They still resolve through `ALIAS_TOOL_ENTRY_BY_NAME` and are validated by their own schemas, but a rollout audit cannot see them.
- **The observation does not itself list every legal tool name.** That is fine for the current provider loop (it sends `providerToolsForSession`), but a text-only agent reading only `get_observation` sees opportunities/hints rather than an authoritative tool list; discovery relies on the prompt's tool block.
- **`get_observation` is not gated by the hub when nothing changes.** See the tool commit finding (F3): a read-only call on corrupt state returns `OK` (P2).

## Fix

- In `src/farmbench/tools/registry/observe.ts`, install schema-rollout status from `providerVisibleTools()` (or include `ALIAS_TOOL_ENTRIES`) so aliases appear in `schemaRolloutReport` (`input-schema-fallbacks.ts:2058`).
- Optional: include a compact `availableToolCount` / phase-gated hint in the observation summary so agents can detect phase-locked tools without guessing.

## Status

- Evidence: `source-verified`, `runtime-probed` (P1, P5, P7), `lat.md/tools.md#Observations`, `lat.md/simulation.md#Phase clock`.
- Outcome: **pass with a minor schema-rollout coverage gap**.
