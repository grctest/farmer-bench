# Stage 4 — Tool payloads

Question: do tool results and payloads carry the same values at every fidelity level? **Lens verdict: NO.**

## Live caller chain (source-verified)

```
src/farmbench/runner/dispatcher.ts#invokeTool (lines ~1040-1070)
  -> invokeToolCore(session, name, args, ...)        // line 1047: handler runs, state commits
  -> observationWithSessionContext(session, name, result.data, mode)  // line 1048
       -> findTool(name); if read-only:
            name === 'get_observation'
              -> applyObservability(withTranscript, {level: session.observability, seed})  // dispatcher-transcript.ts:91
            else
              -> applyAgentObservability(data, {level: session.observability, seed, currentDay, currentYearIndex, protectedKeys?})  // dispatcher-transcript.ts:72
  -> boundToolResultData(projected)                  // dispatcher.ts:1054
  -> { ...result, data } returned to the agent
```

`session.observability` is resolved from `options.observability ?? session.run.state.runConfig?.observability ?? 'full'` (`dispatcher.ts` lines 502–505).

## What works

- **Mutation payloads are never projected.** `observationWithSessionContext` returns `data` unchanged for any tool where `isReadOnlyTool(tool)` is false (`dispatcher-transcript.ts` lines 69–70). So `plant_field`, `sell_spot`, `borrow_operating_line`, etc. return identical data at every level.
- **Projection is post-commit and non-mutating.** `invokeToolCore` returns a handler envelope at line 1047; projection at 1048 operates on `result.data` only. `applyAgentObservability` builds fresh objects/arrays (`projectValue` lines 397–477); `applyObservability` returns copies (lines 185–275). Neither writes to `session.run.state`.
- **Projection is deterministic per level/seed.** `unitDraw` and `scaled` are pure hash functions (`observability.ts` lines 72–84); the same `session.observability`, seed and day produce the same projected payload.

## What is broken or missing

- **F1 (central seam): read-tool payloads are fidelity-dependent.** `get_observation` returns noisy/delayed/missing views via `applyObservability` (noisy: scaled `soilWaterMm`/`gddAccrued`/herd health at lines 96–149; delayed: filtered notices/events at 213–240; missing: dropped records at 242–275). All other read tools are projected by `applyAgentObservability` (lines 351–375, 397–477). The audit lens says fidelity must never touch tool payloads; it does, on a live dispatcher path. The project's docs (`tools.md#Observations` line 7: "read-only results are projected through the session observability level") describe this as intended — the lens and the documented contract conflict.
- **F1 detail: the fidelity level is literally disclosed in the payload.** `applyObservability` attaches `observability: { level, reportKey, notes }` (lines 202–209, 231–238, 266–274); `applyAgentObservability` attaches `observability: { level, notes }` at the root (lines 462–475). `Observation` itself declares `observability?: { level, notes }` (`engine/observe.ts` lines 3441–3445). A text-only agent can read `observability.level === 'noisy'` straight from a tool result.
- **F2: `missing` can silently drop critical records in generic reads.** `projectValue`'s missing branch drops ~20% of any array whose last key is in `MISSING_RECORD_KEYS`, which includes `alerts`, `deadlines`, `notices`, `events` (`observability.ts` lines 300–324, 397–418). Unlike the prompt path, this path has no `unobservableCriticalAlerts` disclosure (`prompt.ts` lines 544–561, 937–939). A critical alert can vanish from a read-tool payload without an id, enabling tool or deadline marker.
- **F3: the `noisyScalars` option is a dead knob.** `applyAgentObservability` accepts `noisyScalars` (lines 353–359) and gates the primitive-leaf noise path on it (lines 421–433), but **no live caller ever sets it** — the only caller (`dispatcher-transcript.ts` lines 72–80) omits it, so it defaults to `false`. The object-branch noise at lines 444–455 ignores the flag entirely. `keyMode` (lines 371–372, 391–395, 458) is likewise never set by a caller; only `protectedKeys` is supplied (memory domain, line 78).

## Evidence

- `src/farmbench/runner/dispatcher.ts#invokeTool` lines 1047–1054; `#invokeToolCore` line 1084; observability resolution lines 502–505.
- `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext` lines 63–98.
- `src/farmbench/runner/observability.ts#applyObservability` 185–275; `#applyAgentObservability` 351–375; `#projectValue` 397–477; `MISSING_RECORD_KEYS` 300–324.
- `src/farmbench/engine/observe.ts#Observation.observability` 3441–3445.
- `lat.md/tools.md#Observations` line 7; `lat.md/providers.md#Fidelity and perturbation` lines 59–64.

## Fix

1. **Decide the contract explicitly.** Either (a) keep projection on read payloads and restate the lens as "fidelity edits the agent's view (prompt + reads), never canonical state" — then F1/F2 remain correctness issues but not a broken promise; or (b) make tool payloads fidelity-free by removing the `observationWithSessionContext` projection (dispatcher-transcript.ts lines 70–97) and relying solely on `prompt.ts#applyObservability`, accepting that a model could then read full state through tools.
2. Protect `alerts`/`deadlines` (or at least critical ones) in `applyAgentObservability` via `protectedKeys`, or emit a `droppedCritical...` disclosure analogous to `prompt.ts#unobservableCriticalAlerts` (F2).
3. Wire `noisyScalars`/`keyMode` from `dispatcher-transcript.ts` or delete them (F3).
