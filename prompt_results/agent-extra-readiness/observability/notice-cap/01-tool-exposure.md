# 01 — Tool exposure

## Scope

Is the observe surface registered, routed by the dispatcher and callable from a fixed-seed run?

## What works

- The agent-facing observe tool is `get_observation`, registered in `src/farmbench/tools/registry/observe.ts:328` (`observeToolEntries`, phase `*`, `domain: 'observe'`). It is in the registry name index at `src/farmbench/tools/registry.ts:227`.
- The handler builds the live view with `buildObservation(state, …)` (`src/farmbench/engine/observe.ts:5509`, called at the handler line 350) and appends `stateHash`, `navBasis`, `evidenceStatusSummary` and optional provenance report.
- Calls are routed through `src/farmbench/runner/dispatcher.ts#invokeTool` (line 961) → `invokeToolCore` (line 1124), which enforces phase gates, schema validation and idempotency before the handler runs.
- The prompt loop gets the same view through `cachedObservation` (`src/farmbench/engine/observe.ts:1067`) / `buildDayPrompt` (`src/farmbench/providers/prompt.ts:511`), so the tool path and the prompt path cannot disagree about the world.
- The read is documented as part of the public contract in `lat.md/tools.md#Observations` and `lat.md/runner-internals.md#Observation and result caching`.

## Evidence

`runtime-probed` — fixed-seed `--seed 1` dispatcher call at day 1 morning:

```text
invokeTool(session, 'get_observation', {})
→ code OK
→ noticeCount 0, notices [] (noticesDropped/actionableNotices absent at zero)
```

The same tool returned the populated view with 100 notices in the day-23 natural probe and the 130-notice burst probe (see [verification.md](verification.md)).

No tool calls failed to route; the only routing nuance is naming: the prompt says "observe tool" while the registered name is `get_observation`. This matches `lat.md/tools.md#Observations` and is not a defect.
