# 8. Evidence — caps in real work-order state

**Verdict: PARTIAL**

## Evidence

- `src/farmbench/engine/scheduler/index.ts:951-966` routes fallback notes into live effects; `tools/registry/observe.ts:413-432` exposes raw work-order rows.
- Runtime-probes used exported scheduler symbols with deterministic in-process inputs (Node 26); no full seed-1 dispatcher season was run because bun is unavailable.

## What works

- Sorting, preemption, cell cap and invariants are proven live by source call chains and probes.

## What is broken or missing for an AI agent

- Run-cap fallback unobserved (SR-01); cap cause not projected into the compact observation (SR-02).

## Fix

- Apply SR-01/SR-02 and capture a seed-1 script probe with an `onNote` sink attached through the live scheduler.

