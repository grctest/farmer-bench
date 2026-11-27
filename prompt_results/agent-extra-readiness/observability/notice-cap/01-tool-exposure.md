# Stage 1 — Tool exposure

## Question

Is the observe tool actually registered, routed by the dispatcher, and callable from a fixed-seed run?

## Intended contract (docs)

`lat.md/tools.md#Observations` says `buildObservation` projects notices into one `Observation`, and `lat.md/tool-catalog.md#Observation and memory` lists `observeToolEntries` as the observation/memory group. `lat.md/tools.md#Tool registry` states one immutable catalog declares every tool and `providerVisibleTools` hides gated placeholders. `lat.md/architecture.md#Key entry points` names `src/farmbench/runner/dispatcher.ts#invokeTool` as the tool-call choke point.

## What works

- `get_observation` is declared at `src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274` (order 0, domain `observe`, phase `*`, non-placeholder) and calls `buildObservation` directly (line 260). `get_notices` is declared at order 4 (lines 385-407) and returns `state.notices` with optional cursor/limit pagination.
- `--seed 1` probe (`noticecap.ts` stage1): `registryCount: 419`; `get_observation` and `get_notices` both `declared:true`, `phase:'*'`, `placeholder:null`; `providerVisible_get_observation:true`; `availableTools(session)` count 406 includes both (`avail.ts`).
- Dispatcher invocation succeeds: `invokeTool(session,'get_observation',{})` → `ok:true, code:'OK'`, `noticeCount` and `notices` present; at the opening state `noticeCount:0, noticesLen:0`.
- The observation carries the notice contract fields `noticeCount` and `notices` side by side (`src/farmbench/engine/observe.ts#Observation:476-477`), so the public surface exposes the gap between total and visible.

## What is broken or missing for an AI agent

- No exposure defect found for the observe tool. The meaningful seam is downstream: `get_notices` (the only public path to the full retained history) returns raw `NoticeState` rows and does not project `enablingTool` — see stage 6 and finding F2.
- `MAX_OBSERVED_NOTICES` is a module-private constant (`src/farmbench/engine/observe.ts:41-42`), not exported or configurable, so no caller can widen the capped view through the public surface; `get_notices` pagination is the only escape hatch.

## Fix

1. None for exposure itself. To make the recovery path honest, apply the enabling-tool projection in `get_notices` (F2).
2. Export a named `MAX_OBSERVED_NOTICES` (or an options field `includeNoticesFrom`) so an agent can request a wider, annotated slice instead of falling back to the raw, unannotated `get_notices`.

## Evidence citations

`src/farmbench/tools/registry/observe.ts#observeToolEntries:247-274,385-407`; `src/farmbench/engine/observe.ts#Observation:444-477,667`, `#MAX_OBSERVED_NOTICES:41-42`; `src/farmbench/runner/dispatcher.ts#invokeTool`, `#availableTools:1453-1469`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`; probes `noticecap.out.json#stage1`, `avail.out`.
