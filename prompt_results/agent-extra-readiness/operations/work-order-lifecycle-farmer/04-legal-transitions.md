# 4. Legal transitions

**Verdict: PASS (source-verified)**

## Evidence

- `src/farmbench/engine/scheduler/work-orders.ts:457-476` — every permitted edge is enumerated.
- `reserveWorkOrder` (610-623), `activateWorkOrder` (625-644), `queueWorkOrder` (646-660), `pauseWorkOrder` (667-690), `resumeWorkOrder` (692-718), `cancelWorkOrder` (720-733), `completeWorkOrder` (1200-1214) all call the gate or an explicit status check.

## What works

- Documented operations follow permitted edges and release bindings on terminal transitions.

## What is broken or missing for an AI agent

- No defect found at this stage; all claims below are source-verified.

## Fix

- No source-level change required.

