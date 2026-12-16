# Stage 1 - Tool exposure

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `get_observation` is registered read-only, phase `'*'`, in
  `src/farmbench/tools/registry/observe.ts#observeToolEntries`
  (observe.ts:316-320).
- The delta path exists on the live dispatcher:
  `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
  keeps the last projected observation per session and returns
  `observationDelta(previous, projected)` when `mode === 'delta'`
  (dispatcher-transcript.ts:91-98).
- `observationDelta` itself is exported from the engine
  (`src/farmbench/engine/observe.ts`, observe.ts:4722-4806).

## What is broken or missing

- `mode` is not declared in the tool's provider schema: the description is
  "Return the current agent-visible observation" (observe.ts:320) and the
  generated fallback schema only exposes described keys, so an agent cannot
  discover delta mode from the tool surface; it is reachable only if the
  dispatcher caller passes `mode` out of band.
- The first call in a session returns the full view (previous is null), and the
  previous view is per session in a WeakMap - correct but undocumented to the
  agent.

## Fix

- Add `mode: 'full' | 'delta'` to the `get_observation` schema (default full) and describe the first-call-is-full rule.
