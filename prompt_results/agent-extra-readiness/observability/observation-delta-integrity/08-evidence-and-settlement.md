# 8. Evidence and settlement — is the delta cosmetic?

**Verdict: PARTIAL**

## Evidence

- Live call chain proven in stage 1: delta mode is not cosmetic, it reaches the agent through the dispatcher.
- `src/farmbench/runner/dispatcher.ts:887` — `boundToolResultData` runs after delta construction.
- `src/farmbench/runner/dispatcher-transcript.ts:166-203` — critical slice does not understand nested `changes` (OD-02).

## What works

- Real notice/work-order/cash movements reach the agent in delta mode under normal size.

## What is broken or missing for an AI agent

- A bounded delta can silently drop critical nested content; digest is recomputable only by an operator with the original payload.

## Fix

- Preserve critical fields before bounding, and record the original-payload digest alongside the bounded envelope for audit.

