# 1. Orientation — agent sees Night before acting

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/observe.ts:1704-1708` — `Observation.phase`.
- `src/farmbench/providers/prompt.ts` states Night is non-interactive with evening pre-commitment (`lat.md/providers.md#Prompt module`).
- `get_observation` is phase `*` and read-only (`tools/registry/observe.ts:301-305`).

## What works

- The agent can determine Night from the observation and prompt before choosing an action.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

