# 3. State mutation — real settlement behind notice/cash movement

**Verdict: PASS (source-verified)**

## Evidence

- `lat.md/finance.md#Night settlement` → `src/farmbench/engine/finance-system.ts#createFinanceSystem` composes >20 ledger passes; cash/debt/NAV are ledger projections (`lat.md/finance.md#Ledger`).
- Notices are appended to `state.notices` by engine/tool emit paths; `buildObservation` reads that array directly (`observe.ts:2449`).
- Work orders are created/transitioned through `src/farmbench/engine/scheduler/work-orders.ts#createWorkOrder` and the ALLOWED table (`work-orders.ts:457-476`).

## What works

- Tool actions mutate real state that the observation projects; notice-only or advisory-only effects are not mistaken for cash by the delta.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

