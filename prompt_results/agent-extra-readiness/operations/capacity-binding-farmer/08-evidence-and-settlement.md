# 8. Evidence that binding is live

**Verdict: PARTIAL**

## Evidence

- `capacityResourcesForState` and `phaseCapacity` have live callers in dispatcher, scheduler, activation and observation (stages 2-3).
- No fixed-seed dispatcher run was captured (bun unavailable); runtime evidence is source-only.

## What works

- Binding is not cosmetic; it gates real tool results and scheduler dispatch.

## What is broken or missing for an AI agent

- Machine-slot floor can misreport capacity (CB-01).

## Fix

- Apply CB-01 and capture a seed-1 probe of inventory before/after a QUEUED vs bound plant order.

