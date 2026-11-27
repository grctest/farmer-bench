# Stage 5 — Queue

`get_processor_queue` is a real, state-backed tool, but the provider-facing schema still advertises a reschedule tool that does not exist and omits the queue read that does.

## What works

- `get_processor_queue` is registered at `src/farmbench/tools/registry/markets.ts:1261-1272` as `readOnly:true`, phase `*`, delegating to `manageProcessorQueue` (`src/farmbench/tools/livestock/registry-livestock-depth.ts:72`), which reads `processorDeliveryUsage` and remaining capacity. A cross-file regression asserts the registration (`tests/unit/agent-readiness-v2-crossfile.test.ts:145-148`).

## What is broken or missing for an AI agent

- `src/farmbench/tools/input-schema-fallbacks.json` still contains a `reschedule_processing_pickup` entry (`['action','pickupDay','pickup_day','scheduledItemId']`) with no registration or handler anywhere in `src/`; `findTool` in `src/farmbench/runner/dispatcher.ts#invokeToolCore` resolves it to `UNKNOWN_TOOL`.
- The same schema has no `get_processor_queue` entry. Reachability survives only because `fallbackArgKeysFor` merges `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor`) and the tool needs only `action`. [[lat.md/tool-domains#Schema fallbacks]]
- The tool description (`markets.ts:898-899`) invites `pickupDay` timing around a forecast, yet there is no way to move the scheduled pickup after booking.

## How to fix

- Implement `reschedule_processing_pickup` with pickup-day capacity validation and usage re-keying, or delete it from the schema.
- Regenerate `input-schema-fallbacks.json` with `get_processor_queue` present and add a registry-vs-schema coverage test.

## Evidence

- `src/farmbench/tools/registry/markets.ts:1261-1272`; `src/farmbench/tools/livestock/registry-livestock-depth.ts:72`; `src/farmbench/tools/input-schema-fallbacks.json` (`reschedule_processing_pickup` present, `get_processor_queue` absent); `tests/unit/agent-readiness-v2-crossfile.test.ts:145-148`; `src/farmbench/runner/dispatcher.ts#invokeToolCore`. [[lat.md/tool-catalog#Tool catalog]]
- Probe availability: `--seed 1` blocked by EIO; schema contents verified directly.
