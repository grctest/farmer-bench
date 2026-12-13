# Stage 1 - Orientation

Does the agent see farm state and the enabling tools before it attempts a mutation?

## What works

- `src/farmbench/engine/observe.ts#buildObservation` (`observe.ts:3336-3343`) is the single observation entry point: it composes `buildObservationContext` (`observe-views.ts:3857`) and `buildObservationTail` (`observe-views.ts:4246`) so the agent gets clock, cash, fields, herds, work orders, notices and market state before acting.
- It has live callers across the public surface: the `get_observation` tool (`src/farmbench/tools/registry/observe.ts:59,337`), the play loop (`src/farmbench/runner/play.ts:175`), the delegated supervisor (`src/farmbench/runner/delegation.ts:126`), the dashboard session (`src/_elysia/app/src/sessions/observation.ts:1028`) and the validity performance gate (`src/farmbench/validity/performance.ts:170`). It is exported publicly (`src/farmbench/public/engine-core.ts:113`).
- Tool discovery/argument aliases are wired: `installSchemaRolloutTools(TOOL_REGISTRY)` binds the registry at import time (`src/farmbench/runner/tool-validation.ts:18`), `toolSchemaStatus`/`schemaRolloutReport` are live in `validateToolArgs` (`tool-validation.ts:304-315`), and `ENV_TOOL_NAME_ALIASES` (`src/farmbench/tools/input-schema-fallbacks.ts:20-27`) maps legacy environment names onto current tools.
- Boundary validation rejects malformed args before a handler runs (`tool-validation.ts:287-352`), including unsupported declared args (`unsupportedToolArgs`, `tool-validation.ts:157-182`).

## What is missing / residual risk

- The schema rollout is still staged: a tool with no `inputSchema` returns `{ ok: true }` from `validateToolArgs` (`tool-validation.ts:316-318`), so unknown keys reach the handler unless the tool opts into the strict path. `FARMBENCH_STRICT_SCHEMAS=1` closes this (`tool-validation.ts:304-315`) but is off by default. This is a documented migration state (`lat.md/error-model.md#Validation boundaries`), not a hub break: the handler still cannot commit invalid state because the dispatcher runs the hub afterwards (stage 2).
- `toolSchemaStatus` returns `'unknown'` for an unregistered tool name (`input-schema-fallbacks.ts:1892-1900`); the rollout report therefore cannot distinguish "not yet migrated" from "not a tool" by name alone.
- No placeholder tools (`placeholder: true`) are registered in the current tree, so every exposed tool is reachable.

## Verdict

Functional. Orientation exposes state and enabling tools through live readers; the permissive-schema rollout is a known migration seam, not a dead end.
