# 8. Evidence that the gate is not cosmetic

**Verdict: PARTIAL**

## Evidence

- Gate is applied at a live choke point used by direct and batch invocations (`invokeToolInternal`).
- No seed-1 runtime transcript was captured (NG-04).

## What works

- Source chain proves the gate is live, not advisory.

## What is broken or missing for an AI agent

- Runtime evidence missing; dry-run gap remains (NG-01).

## Fix

- Apply NG-01 and NG-04.

