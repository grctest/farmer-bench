# 6. Terminal rebinding

**Verdict: PARTIAL**

## Evidence

- `work-orders.ts:473-475` — `complete`, `cancelled`, `failed` have empty `ALLOWED` sets.
- `registry-work-order-activation.ts:175-177` — active/queued/reserved short-circuit; terminal orders fall through to reserve/activate and are refused via catch (WO-02).

## What works

- Terminal orders cannot be rebound to a new field or operation in the live engine.

## What is broken or missing for an AI agent

- Error shape is inconsistent across tools (WO-02).

## Fix

- Apply WO-02.

