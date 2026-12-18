# Stage 6 — Round trip

Question: does an identical tool call at low fidelity mutate exactly the same canonical state as at high fidelity?

## What works

- **One guard path, level-independent.** `invokeTool` calls `invokeToolCore` (`src/farmbench/runner/dispatcher.ts` lines 1047, 1084 onward). Guards (round budget, payload size, unknown tool, phase, bankruptcy, 3-strike locks, schema validation) read `session` state and the tool registry — none read `session.observability`. A grep of `src/farmbench/runner/` for `session.observability` finds only `dispatcher-transcript.ts` lines 73, 92 (projection inputs), never a handler or guard.
- **State commit precedes projection.** `invokeToolCore` returns the handler envelope at line 1047; `observationWithSessionContext` projects only `result.data` at line 1048. Mutation tools are returned untouched (`dispatcher-transcript.ts` lines 69–70: `if (tool === undefined || !isReadOnlyTool(tool)) return data`). So fidelity cannot be fed back into the next handler call through state.
- **Idempotency/budget caches are level-independent.** `cacheKey = idempotencyKey(session, name, args, callId)` (dispatcher.ts line 1039) and the round counter are keyed on call content, not fidelity. Replaying the same call at `full` and `missing` with a fresh session yields the same handler effect.
- **Dry-run previews run on cloned state** (docs: `lat.md/simulation.md#Phase clock` line 13) and are read-only in effect, so their level-dependent presentation cannot settle anything.

## What is broken or missing

- **No executed A/B was performed** (operator forbade tests/probes). The "identical mutation" conclusion is from static tracing, not an observed `--seed 1` hash comparison across levels.
- **A subtle consumption-path caveat, not a state mutation:** a *model* acting on a projected read could issue different calls at different levels (e.g. because a critical alert was dropped — finding F2). The state mutation for any *given* call is level-invariant, but the sequence of calls an agent chooses is not. This is inherent to partial observability and is not a canonical-state defect.
- **`runScenario`'s `missing` downgrade** (finding F9) means a scenario that believes it is at `missing` may actually be driven at `full`, so an A/B keyed on the reported level could compare the wrong views. See stage 8.

## Evidence

- `src/farmbench/runner/dispatcher.ts#invokeTool` lines 1039–1070; `#invokeToolCore` line 1084; observability resolution 502–505.
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` lines 63–98.
- Grep evidence: `session.observability` appears only at `dispatcher-transcript.ts` lines 73, 92 within `src/farmbench/runner/`.
- `lat.md/tools.md#Dispatcher sessions` lines 17–23; `lat.md/runner-internals.md#Guards, limits, and validation` lines 27–29.

## Fix

None for the canonical mutation path. For an executed guarantee, add a committed fixed-seed cross-level dispatcher probe that asserts equal post-call state hashes (the operator forbade running it here).
