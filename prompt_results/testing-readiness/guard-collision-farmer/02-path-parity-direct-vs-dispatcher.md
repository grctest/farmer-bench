# Path parity: direct engine path vs dispatcher

## What the design promises

`lat.md/runner-internals.md#Guards, limits, and validation`: guard order is shared by both entry points because `invokeDirectTool` delegates to `invokeToolCore`.

## What the code does (source-verified)

- `src/farmbench/runner/scripted.ts#invokeDirectTool` (1404-1418) calls `invokeToolCore(session, name, args, undefined, true)` and returns `{ ok, code, data }` - no envelope, no transcript, no call id.
- `src/farmbench/runner/dispatcher.ts#invokeTool` -> `invokeToolInternal` -> `invokeToolCore` with a call id and round counting.
- Because the guard chain lives once in `invokeToolCore`, every precedence in [01](01-guard-order-contract.md) is identical on both paths. The only differences are the wrapper: the dispatcher adds idempotency (`idempotencyKey` includes tool name, args, phase, day, year and optional call id), transcript recording, observability projection and bounded result data; direct mode skips all of them.
- Consequence: the direct path has no replay cache, so an identical call re-executes (and can charge another round) instead of returning a cached envelope. That is a deliberate difference in the wrapper, not in guard precedence.

## Verdict

PASS for the tested property ("same winning code across paths"). The differing envelopes/idempotency should be stated in the audit record rather than assumed away.
