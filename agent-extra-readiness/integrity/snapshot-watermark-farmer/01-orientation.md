# Stage 1 — Orientation

## Question

Does the agent see current watermark/cursor values before it commits?

## Intended contract (docs)

`lat.md/persistence-formats.md#Snapshot storage module` names `readWatermarks` / `writeWatermarks` as the append-cursor pair and `persistLedgerAndEvents` as the bounded writer. `lat.md/runner-internals.md#Concurrency and commit helpers` says `commitSessionPhase` "owns transcript slicing, commit watermarks, and grid snapshots." `lat.md/tools.md#Observations` and `lat.md/tool-domains.md#Schema fallbacks` promise that enabling state reaches the agent through `buildObservation` and the fallback argument schemas. `lat.md/cli-and-operations.md#Replay and reporting` describes `openReplayCursor` / `stepCursor` as the operator replay path.

## What works

- `buildObservation` is live and rich: the `--seed 1` dispatcher probe returned 33 keys (`yearIndex`, `day`, `phase`, `tick`, `cashCents`, `opportunities`, `workOrders`, `cashFlow`, `pendingInputs`, `readiness`, `alerts`, `deadlines`, …), matching `lat.md/tools.md#Observations`. `invokeTool(session, 'get_observation', {})` returned `ok: true`.
- The registry is fully discoverable: `listTools()` returned 408 tools, so the public tool surface itself is reachable from an agent session.
- The opening cursor is readable *out of band* by an operator holding the `RunStore`: `readWatermarks(db, 'wm-A')` returned `{postingCount: 1, eventCount: 0}` before any phase commit (the opening ledger posting).

## What is broken or missing for an AI agent

- **No watermark/cursor in the observation.** The probe serialized the observation and regexed it: `mentionsWatermark: false`; none of the 33 keys is a cursor, checkpoint, or posting/event count. An agent cannot tell, before committing, how far the append stream has advanced.
- **No agent-facing tool exposes cursors.** Filtering all 408 tool names for `watermark|cursor|checkpoint|replay|ledger` returned `watermarkLikeTools: []`. There is no `get_replay_status`, `get_watermarks`, or equivalent in `src/farmbench/tools/registry/observability.ts#observabilityToolEntries`.
- **The schema-fallback surface has no cursor keys.** `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` / `#TOOL_ARG_KEYS_BY_NAME` cover farm tools; they cannot make a non-existent cursor tool callable.
- `readWatermarks` is reachable only by code holding a raw `Database` (`src/farmbench/persistence/snapshot-storage.ts#readWatermarks:103`), which is outside the public tool surface a model may call.

## Fix

1. Add a read-only `get_replay_status` tool to `src/farmbench/tools/registry/observability.ts#observabilityToolEntries` returning `readWatermarks`, the `RunCheckpoint` from `checkpointRun`, the snapshot/frame count, and the duplicate-tick count computed from `listSnapshots`.
2. Add a compact `persistence` view to `src/farmbench/engine/observe.ts#buildObservation` with the same cursor/checkpoint fields so a text-only agent can reason about commit progress without a separate tool call.
3. Add the tool name to `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS` (no arguments) and regenerate `src/farmbench/api-manifest.json`.

## Evidence citations

`src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/tools/registry.ts#listTools`, `src/farmbench/tools/input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS`, `src/farmbench/persistence/snapshot-storage.ts#readWatermarks:103`; `--seed 1` probe fields `observationKeys`, `mentionsWatermark`, `watermarkLikeTools`, `totalToolCount`, `openingWatermarks`. `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Schema fallbacks`.
