# Stage 1 — Tool exposure

## Question

Is the observe tool registered, routed by the dispatcher, and callable from a fixed-seed run, and does the observation actually carry a `readiness` view?

## Intended contract (docs)

`lat.md/tools.md#Observations` states that a compact `readiness` view reports each employed hand's role/skill/fatigue/certifications alongside per-herd care-due reasons, "so delegation and daily chores do not need hidden-state lookups." `lat.md/tool-catalog.md#Observation and memory` names `observeToolEntries` and `observabilityToolEntries` as the observation tools; `lat.md/tool-domains.md#Schema fallbacks` says fallback schemas expose handler arguments so native callers can send real args.

## What works

- `get_observation` is registered (`src/farmbench/tools/registry/observe.ts#observeToolEntries:251-272`) and dispatched successfully: seed-1 probe `get_observation_ok: true`, `get_herd_status_ok: true`.
- The observation carries `readiness` with subkeys `[crew, herdCare]` (`src/farmbench/engine/observe.ts#buildObservation:1282`; type at `:546-550`). Probe: `readiness_key_present: true`, `observation_key_count: 32`.
- `get_herd_status` is live and returns the full `careStatus` object per herd (`src/farmbench/tools/registry/foundation.ts:246,501-545`), so the raw care detail exists behind a tool.
- `husbandry_task` and `manage_livestock` are registered and available once a herd exists (`src/farmbench/tools/registry/animal-care.ts:204-216`; `src/farmbench/tools/livestock/livestock.ts:23-33`). Registry scan found 419 tools; fallback arg keys are live (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:376`, `#toolArgSchema:555`, consumed at `src/farmbench/tools/registry.ts:11`).

## What is broken or missing for an AI agent

- There is no dedicated readiness tool: probe `tool_names_with_readiness: []`. The only way to see readiness is to parse the 32-key `get_observation` blob, and no schema field names a care chore, due day, or enabling tool.
- `lat.md/tools.md#Observations` promises "care-due reasons" are enough to avoid hidden-state lookups, but the actual `HerdCareObservation` has only five fields (`herdId, due, neglected, withdrawalTicks, housingHeadroom`) — the days and tool names live only in a *different* tool (`get_herd_status`) and in action results, forcing the exact hidden-state lookup the doc says is unnecessary.

## Fix

1. Add a read-only `get_readiness` tool in `observabilityToolEntries` returning `readiness.crew` and `readiness.herdCare` with due day, chore, enabling tool and alternatives (see Stages 3–4).
2. Extend `HerdCareObservation` with `dueDay`/`overdueDays`, `tool`, `args`, and `alternatives` so a text-only agent can act without a second call.

## Evidence citations

`src/farmbench/tools/registry/observe.ts:251-272`; `src/farmbench/engine/observe.ts#buildObservation:1282`, `#Observation:546-550`; `src/farmbench/tools/registry/foundation.ts:246,501-545`; `src/farmbench/tools/registry/animal-care.ts:204-216`; seed-1 probe fields `get_observation_ok`, `readiness_key_present`, `readiness_subkeys`, `tool_names_with_readiness`, `observation_key_count`; `lat.md/tools.md#Observations`, `lat.md/tool-catalog.md#Observation and memory`.
