# 6. Alias probe

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/runner/dispatcher.ts:971-998` — canonical `findTool` only; unknown names are `UNKNOWN_TOOL`, three strikes lock.
- `src/farmbench/runner/perturbation.ts:119-133` — `_v2` aliases are translated back before dispatch.

## What works

- No alias can bypass the phase gate.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

