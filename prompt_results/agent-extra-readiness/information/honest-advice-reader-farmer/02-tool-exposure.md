# Stage 2 — Tool exposure

## Question

Is `get_advice` registered, routed by the dispatcher, and callable from a fixed-seed `--seed 1` run?

## Intended contract (docs)

`lat.md/tools.md#Tool registry` (lines 7–11) says `TOOL_REGISTRY` is built once from per-domain entries and `availableToolsForState` filters by phase and state. `lat.md/tools.md#Dispatcher sessions` (lines 13–17) says `invokeTool` enforces budgets, validation, and idempotency per call. `lat.md/tool-catalog.md#Info, compliance, and systems` names `infoAdviceToolEntries` as the group that sells information.

## What works

- `infoAdviceToolEntries` defines a single tool `get_advice` (`src/farmbench/tools/registry/info-advice.ts:37-255`), order 54, domain `observe`, phase `*`, with a free-read branch (empty `sourceId`) and a paid branch.
- It is assembled into the registry: `src/farmbench/tools/registry.ts:43` imports it and `:118` spreads it into `TOOL_REGISTRY`. Probe: `registryHasGetAdvice: true`.
- It is phase-available: `availableToolsForState(run.state, 'morning')` includes `get_advice` (probe: `getAdviceAvailableMorning: true`).
- It is actually callable through the public dispatcher. The leak probe made 24 successful `invokeTool(session, 'get_advice', {source, topic})` calls on a `createRun({seed:'1'})` session, all returning `ok: true` with a settled `data.observation`; paid sources posted a `professional_fees`/`cash` ledger entry and decremented cash.
- The free read is callable with `invokeTool(session, 'get_advice', {})` and returned `freeReadOk: true` with the 8-source list.
- Sibling tools are wired too: `get_info_network` and `attend_event` are registered and callable; `attend_event` returned `OK` and recorded the `grain_rescue_training` flag in the probe.

## What is broken or missing for an AI agent

- No routing defect was observed: registration → phase filter → dispatcher → handler → settlement all work. The tool-exposure link is **not** the failure; the failure is in what the handler publishes (stages 4–5).
- Minor schema gap: the fallback schema exposes `source` and `topic` but not `sourceId`/`source_id`, while the handler accepts all three via `stringArgAny`. A provider that sends only `sourceId` would be rejected by the closed schema; the documented alias surface (`lat.md/tool-domains.md#Argument normalization`) is not mirrored here. Low severity — `source` is the documented argument.
- Round-limit auto-close is observable during heavy probing: 24 calls in one morning advanced the session from 4 to 6 ticks by `closePhaseAtRoundLimit` (`dispatcher.ts:814`). This is intended behavior, but a persona batching many `get_advice` reads will silently cross phase boundaries; the probe therefore captured canonical truth immediately before each call.

## Fix

1. Add `sourceId`/`source_id` to the `get_advice` entry in `src/farmbench/tools/input-schema-fallbacks.json` so the published schema matches the handler's accepted aliases, then regenerate the fallback module.
2. No fix needed for registration/dispatch; keep this stage as a passing check in regression.

## Evidence citations

`src/farmbench/tools/registry/info-advice.ts:37-255`; `src/farmbench/tools/registry.ts:43,118`; `src/farmbench/runner/dispatcher.ts#invokeTool:803-825`, `#invokeToolInternal:828-869`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor:345-352`; `probes/out-advice-leak.json` fields `getAdviceRegistered`, `getAdviceAvailableMorning`, `trials`; `probes/out-orientation.json` fields `toolExposure.*`, `knowledgeFlags.attendEventOk`.
