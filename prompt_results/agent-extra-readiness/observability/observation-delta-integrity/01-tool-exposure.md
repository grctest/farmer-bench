# 1. Tool exposure — get_observation is registered and routed

**Verdict: PASS (source-verified + runtime-probed).** Delta mode is live, but its opt-in argument is not advertised to the agent.

## Contract / docs

`lat.md/tools.md#Observations` states the provider loop rebuilds the observation per round and trims it; `lat.md/runner-internals.md#Turn transcripts` states a `mode:'delta'` read returns only changes for that session.

## Evidence

- **source-verified** — `src/farmbench/tools/registry/observe.ts:302-324` registers `get_observation`, phase `'*'`, domain `observe`; the `get_` prefix makes it read-only via `src/farmbench/tools/registry-types.ts#isReadOnlyTool`.
- **source-verified** — `src/farmbench/runner/dispatcher.ts:884-890` calls `observationWithSessionContext(..., observationModeFromArgs(args))`, then bounds the result.
- **source-verified** — `src/farmbench/runner/dispatcher-transcript.ts:49-55` selects `'delta'` only for `args.mode === 'delta'`; line 94 calls `observationDelta(previous, projected)`.
- **runtime-probed** — `seed=1`, `invokeTool(session,'get_observation',{})` → code `OK`; payload exposes `finance`, `noticeCount`, `workOrderCount`, `tick`, `day`, `phase`. A following `invokeTool(...,{mode:'delta'})` also returned `OK` with delta framing keys.

## What works

Registration, phase filter, dispatcher routing and the live delta call are all wired; no provider model is needed.

## What is broken / missing

`registry/observe.ts:306` describes the tool only as "Return the current agent-visible observation." An agent cannot discover `mode:"delta"` from the published schema or description (finding OD-04 residual, Low).

## Fix

Add `mode` to the `get_observation` input schema/description with an explicit `delta` example and note that the baseline refreshes on every read (see stage 7).
