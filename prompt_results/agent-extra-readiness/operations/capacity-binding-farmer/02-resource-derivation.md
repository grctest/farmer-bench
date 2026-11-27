# 2. Resource derivation — real slots from state

**Verdict: PARTIAL**

## Evidence

- `src/farmbench/engine/scheduler/capacity.ts:194-241` — crew from employed hands, machines/trucks from serviceable fleet with a delivered/condition/out-of-service filter.
- Live callers include `runner/dispatcher.ts:387-389`, `scheduler/index.ts:620`, `tools/registry-work-order-activation.ts:151`, `observe-views.ts:3080`.

## What works

- Hiring or buying serviceable kit raises the slots reported to the agent and used by dispatch.

## What is broken or missing for an AI agent

- The machine floor can fabricate one slot (CB-01).

## Fix

- Apply CB-01.

