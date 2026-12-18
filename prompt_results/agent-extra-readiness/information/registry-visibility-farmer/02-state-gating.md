# Stage 2 — State gating

**Question (section 3.2):** does `availableToolsForState` filter by phase and farm state without hiding callable tools?

## What works (source-verified)

- `src/farmbench/tools/registry.ts#availableToolsForState` (line 1054-1088) is the second filter. It:
  - takes `toolsForPhase(phase)` (line 1037, backed by `TOOLS_BY_PHASE` at 983, where `'*'` tools belong to all five phases via `src/farmbench/tools/registry-types.ts#isToolAvailableInPhase`, line 152);
  - drops tools failing `isAgentAdmitted` (placeholder / `agentSafe: false`, line 962);
  - applies each `tool.available(state)` predicate (line 1064);
  - checks `prerequisite` domains via `hasDomain` (line 1065-1070);
  - hides `hire_contractor` when `externalLaborAllowed(state)` is false (line 1071);
  - gates the nine `LIVESTOCK_ONLY_TOOLS` (line 1041) on `hasDomain(state, 'livestock')`, with the documented `sell_product` value-added exception (line 1077);
  - re-appends alias entries only when their canonical target was admitted (line 1082-1086), via `src/farmbench/tools/registry.ts#resolveToolName` (line 943).
- Neither `get_info_network` nor `scout_field_visit` has an `available`/`prerequisite` predicate, is a livestock-only name, or is the external-labor name. Both are therefore admitted in every phase and farm state where the phase matches. This matches `lat.md/tool-domains.md#Registry groups` and `lat.md/tool-catalog.md#Tool catalog` ("superset filtered later").
- The dispatcher enforces the same predicates at invoke: `prerequisite` (dispatcher.ts:1264-1283), external labor (`:1195-1207`), and membership in `availableToolsForSession` (`:1297-1299`). Phase advance clears failure counts and locks (`dispatcher.ts:824-825`), so a prior rejection does not persist across phases.

## What is broken or missing

- **Discovery gating is not invoke gating.** `availableToolsForState` filters by declared phase only; it does not apply the "night is non-interactive" rule that `invokeToolCore` applies (dispatcher.ts:1242-1262). Consequently it admits every non-read-only `'*'` tool at night — including `scout_field_visit` — even though dispatch refuses it. This is the root of finding F1.
- **External-labor asymmetry (F5).** `availableToolsForState` hides only `hire_contractor` (line 1071), but `invokeToolCore` blocks all five names in `src/farmbench/tools/tool-codes.ts#EXTERNAL_LABOR_GATED_TOOLS` (line 94: `hire_worker`, `hire_contractor`, `cancel_contractor_booking`, `assign_task`, `delegate_work_order`). With `runConfig.allowExternalLabor === false` (dashboard-configurable, `src/farmbench/engine/labour-management.ts#externalLaborAllowed`, line 148), four tools remain advertised but uncallable.

## How to fix

- In `src/farmbench/runner/dispatcher.ts#availableToolsForSession` (line 545), when the live clock phase is non-interactive and the session phase is not `reflection`, filter the set to read-only tools plus `end_phase`/`end_day`/`reflect`, mirroring `invokeToolCore`'s guard. This is the single-line-authority fix for F1.
- In `src/farmbench/tools/registry.ts#availableToolsForState`, replace the single `hire_contractor` check with membership in the shared `EXTERNAL_LABOR_GATED_TOOLS` set so discovery and dispatch use one authority (F5).

**Live-caller chain:** `availableToolsForState` (`registry.ts:1054`) ← called by `dispatcher.ts#availableToolsForSession` (`:545`, call `:547`) ← called by `dispatcher.ts#availableTools` (`:1719`, call `:1739`) and by `invokeToolCore` membership guard (`:1297`). Also called by `src/_elysia/app/src/sessions/observation.ts:3193` (dashboard tool surface).
