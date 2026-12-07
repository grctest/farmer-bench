# Stage 1 - Orientation

Can the agent see available advice sources and their published accuracy before
any sale?

**Verdict: Fully functional.**

## Evidence matrix

| Element | Detail | Evidence |
|---|---|---|
| `get_advice` lists sources | id, kind, accuracy, bias, cost, lag, hours, conflict, covered | `src/farmbench/tools/registry/info-advice.ts:361-377` |
| Source table | eight published sources | `src/farmbench/engine/info-network.ts:54-135` |
| Tool registration | `infoAdviceToolEntries` in registry | `src/farmbench/tools/registry.ts:140` |
| Phase | `*` | `info-advice.ts:241` |
| Topics | invalid topics rejected with supported list | `info-advice.ts:344-360` |
| Observation briefing | rumours included in `get_observation` | `src/farmbench/tools/registry/observe.ts:347-353` |

## Trace

Calling `get_advice` with no `source` returns the published source table with
accuracy, bias, lag and cost, plus standing-based free guidance. The agent can
therefore choose a source before buying a read or selling.

## What works

- Accuracy and bias are visible up front for every source.
- Unsupported topics are rejected before any charge.

## What is missing

- Accuracy values are marked "provisional and unverified" in source
  (`info-network.ts:47-53`); the agent is shown numbers that are not calibrated.

## Fix

Publish a confidence/provisional flag per source row so the agent knows the
accuracy is an estimate.

## Evidence class

source-verified.
